import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { DatabaseSync } from "node:sqlite";

const dataDirectory = path.resolve(".data");
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new DatabaseSync(
  path.join(dataDirectory, "parsons.db")
);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL
      REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS concept_progress (
    user_id INTEGER NOT NULL
      REFERENCES users(id) ON DELETE CASCADE,
    concept TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    challenge_rating REAL NOT NULL DEFAULT 1,
    solved_count INTEGER NOT NULL DEFAULT 0,
    average_time REAL NOT NULL DEFAULT 0,
    average_attempts REAL NOT NULL DEFAULT 0,
    average_hints REAL NOT NULL DEFAULT 0,
    last_context TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, concept)
  );

  CREATE TABLE IF NOT EXISTS problem_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    puzzle_id TEXT NOT NULL,
    user_id INTEGER NOT NULL
      REFERENCES users(id) ON DELETE CASCADE,
    concepts TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    context TEXT NOT NULL DEFAULT '',
    correct INTEGER NOT NULL,
    attempts INTEGER NOT NULL,
    hints_used INTEGER NOT NULL,
    elapsed_seconds INTEGER NOT NULL,
    completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, puzzle_id)
  );
`);
db.exec(`
    CREATE TABLE IF NOT EXISTS problem_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        prompt TEXT NOT NULL,
        solution TEXT NOT NULL,
        concepts TEXT NOT NULL,
        context TEXT,
        level INTEGER NOT NULL,
        attempts INTEGER DEFAULT 1,
        hints_used INTEGER DEFAULT 0,
        elapsed_seconds INTEGER DEFAULT 0,
        completed_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE
    )
`);
db.exec(`
  INSERT INTO problem_history (
    user_id,
    title,
    prompt,
    solution,
    concepts,
    context,
    level,
    attempts,
    hints_used,
    elapsed_seconds,
    completed_at
  )
  SELECT
    result.user_id,
    result.title,
    '[Question text was not saved for this older completion.]',
    '[Solution code was not saved for this older completion.]',
    result.concepts,
    result.context,
    0,
    result.attempts,
    result.hints_used,
    result.elapsed_seconds,
    result.completed_at
  FROM problem_results AS result
  WHERE NOT EXISTS (
    SELECT 1
    FROM problem_history AS history
    WHERE history.user_id = result.user_id
      AND history.title = result.title
      AND COALESCE(history.context, '') = result.context
      AND history.concepts = result.concepts
      AND history.attempts = result.attempts
      AND history.hints_used = result.hints_used
      AND history.elapsed_seconds = result.elapsed_seconds
      AND ABS(
        CAST(strftime('%s', history.completed_at) AS INTEGER) -
        CAST(strftime('%s', result.completed_at) AS INTEGER)
      ) <= 2
  );
`);
const SESSION_DAYS = 7;

function cleanUsername(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function parseCookies(request) {
  return Object.fromEntries(
    String(request.headers.cookie || "")
      .split(";")
      .map(function(part) {
        return part.trim();
      })
      .filter(Boolean)
      .map(function(part) {
        const separator = part.indexOf("=");

        if (separator === -1) {
          return [part, ""];
        }

        return [
          part.slice(0, separator),
          decodeURIComponent(
            part.slice(separator + 1)
          )
        ];
      })
  );
}

function tokenHash(token) {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

function createSession(response, userId) {
  const token = crypto
    .randomBytes(32)
    .toString("hex");

  const expires = new Date(
    Date.now() + SESSION_DAYS * 86400000
  );

  db.prepare(`
    INSERT INTO sessions (
      token_hash,
      user_id,
      expires_at
    )
    VALUES (?, ?, ?)
  `).run(
    tokenHash(token),
    userId,
    expires.toISOString()
  );

  const secure =
    process.env.NODE_ENV === "production"
      ? "; Secure"
      : "";

  response.setHeader(
    "Set-Cookie",
    `parsons_session=${token}; ` +
      `HttpOnly; SameSite=Lax; Path=/; ` +
      `Max-Age=${SESSION_DAYS * 86400}${secure}`
  );
}

export function optionalAuth(
  request,
  response,
  next
) {
  const token =
    parseCookies(request).parsons_session;

  request.user = null;

  if (token) {
    const user = db.prepare(`
      SELECT
        users.id,
        users.username,
        users.display_name AS displayName
      FROM sessions
      JOIN users
        ON users.id = sessions.user_id
      WHERE sessions.token_hash = ?
        AND sessions.expires_at > ?
    `).get(
      tokenHash(token),
      new Date().toISOString()
    );

    request.user = user || null;
  }

  next();
}

export function requireAuth(
  request,
  response,
  next
) {
  if (!request.user) {
    return response.status(401).json({
      error: "Please log in first."
    });
  }

  next();
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName:
      user.displayName || user.display_name
  };
}

export function registerAccountRoutes(app) {
  app.post(
    "/api/auth/register",
    function(request, response) {
      const username =
        cleanUsername(request.body.username);

      const displayName = String(
        request.body.displayName || ""
      ).trim();

      const password = String(
        request.body.password || ""
      );

      if (
        !/^[a-z0-9_.-]{3,30}$/.test(username)
      ) {
        return response.status(400).json({
          error:
            "Username must be 3–30 characters " +
            "and use letters, numbers, dots, " +
            "dashes, or underscores."
        });
      }

      if (
        displayName.length < 1 ||
        displayName.length > 50
      ) {
        return response.status(400).json({
          error: "Enter a display name."
        });
      }

      if (password.length < 8) {
        return response.status(400).json({
          error:
            "Password must contain at least " +
            "8 characters."
        });
      }

      try {
        const passwordHash =
          bcrypt.hashSync(password, 12);

        const result = db.prepare(`
          INSERT INTO users (
            username,
            display_name,
            password_hash
          )
          VALUES (?, ?, ?)
        `).run(
          username,
          displayName,
          passwordHash
        );

        const user = {
          id: Number(result.lastInsertRowid),
          username: username,
          displayName: displayName
        };

        createSession(response, user.id);

        response.status(201).json({
          user: publicUser(user)
        });
      } catch (error) {
            const duplicateUsername =
                error.errcode === 2067 ||
                String(error.message)
                .includes(
                    "UNIQUE constraint failed: users.username"
                );

            if (duplicateUsername) {
                return response
                .status(409)
                .json({
                    error:
                    "That username already exists. " +
                    "Log in or choose a different username."
                });
            }

            throw error;
        }
    }
  );

  app.post(
    "/api/auth/login",
    function(request, response) {
      const username =
        cleanUsername(request.body.username);

      const password = String(
        request.body.password || ""
      );

      const user = db.prepare(`
        SELECT *
        FROM users
        WHERE username = ?
      `).get(username);

      if (
        !user ||
        !bcrypt.compareSync(
          password,
          user.password_hash
        )
      ) {
        return response.status(401).json({
          error:
            "Incorrect username or password."
        });
      }

      createSession(response, user.id);

      response.json({
        user: publicUser(user)
      });
    }
  );

  app.post(
    "/api/auth/logout",
    requireAuth,
    function(request, response) {
      const token =
        parseCookies(request).parsons_session;

      if (token) {
        db.prepare(`
          DELETE FROM sessions
          WHERE token_hash = ?
        `).run(tokenHash(token));
      }

      response.setHeader(
        "Set-Cookie",
        "parsons_session=; HttpOnly; " +
          "SameSite=Lax; Path=/; Max-Age=0"
      );

      response.json({
        ok: true
      });
    }
  );
  app.get(
      "/api/account/problem-history",
      requireAuth,
      (request, response) => {
          const problems = db.prepare(`
              SELECT
                  id,
                  title,
                  prompt,
                  solution,
                  concepts,
                  context,
                  level,
                  attempts,
                  hints_used AS hintsUsed,
                  elapsed_seconds AS elapsedSeconds,
                  completed_at AS completedAt
              FROM problem_history
              WHERE user_id = ?
              ORDER BY id DESC
          `).all(request.user.id);

          response.json({
              problems: problems.map(function (problem) {
                  return {
                      ...problem,
                      concepts: JSON.parse(problem.concepts)
                  };
              })
          });
      }
  );
  app.get(
    "/api/auth/me",
    function(request, response) {
      response.json({
        user: request.user
          ? publicUser(request.user)
          : null
      });
    }
  );

  app.get(
    "/api/progress",
    requireAuth,
    function(request, response) {
      const progress = db.prepare(`
        SELECT
          concept,
          level,
          challenge_rating
            AS challengeRating,
          solved_count
            AS solvedCount,
          average_time
            AS averageTime,
          average_attempts
            AS averageAttempts,
          average_hints
            AS averageHints,
          last_context
            AS lastContext
        FROM concept_progress
        WHERE user_id = ?
        ORDER BY updated_at DESC
      `).all(request.user.id);

      response.json({
        progress: progress
      });
    }
  );

  app.post(
    "/api/progress/complete",
    requireAuth,
    function(request, response) {
      const title = String(
        request.body.title || ""
      );

      const prompt = String(
        request.body.prompt || ""
      );

      const solution = String(
        request.body.solution || ""
      );

      const context = String(
        request.body.context || ""
      );

      const level = Math.max(
        1,
        Number(request.body.level) || 1
      );
      const concepts =
        Array.isArray(request.body.concepts)
          ? [
              ...new Set(
                request.body.concepts
                  .map(String)
                  .filter(Boolean)
              )
            ]
          : [];

      const puzzleId = String(
        request.body.puzzleId || ""
      );

      const attempts = Math.max(
        1,
        Number(request.body.attempts) || 1
      );

      const hints = Math.max(
        0,
        Number(request.body.hintsUsed) || 0
      );

      const seconds = Math.max(
        0,
        Number(
          request.body.elapsedSeconds
        ) || 0
      );

      if (
        !puzzleId ||
        concepts.length === 0 ||
        !title ||
        !prompt ||
        !solution
      ) {
        return response.status(400).json({
          error:
            "Missing puzzle or concept information."
        });
      }

      const alreadySaved = db.prepare(`
        SELECT id
        FROM problem_results
        WHERE user_id = ?
          AND puzzle_id = ?
      `).get(
        request.user.id,
        puzzleId
      );

      if (alreadySaved) {
        return response.status(409).json({
          error:
            "This completed problem was " +
            "already recorded."
        });
      }

      db.exec("BEGIN");
        try {
          db.prepare(`
            INSERT INTO problem_results (
              puzzle_id,
              user_id,
              concepts,
              title,
              context,
              correct,
              attempts,
              hints_used,
              elapsed_seconds
            )
            VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
          `).run(
            puzzleId,
            request.user.id,
            JSON.stringify(concepts),
            String(
              request.body.title || ""
            ),
            String(
              request.body.context || ""
            ),
            attempts,
            hints,
            seconds
          );
          db.prepare(`
            INSERT INTO problem_history (
              user_id,
              title,
              prompt,
              solution,
              concepts,
              context,
              level,
              attempts,
              hints_used,
              elapsed_seconds
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            request.user.id,
            title,
            prompt,
            solution,
            JSON.stringify(concepts),
            context || "",
            Number(level) || 1,
            Number(attempts) || 1,
            Number(hints) || 0,
            Number(seconds) || 0
          );

          concepts.forEach(
            function(concept) {
              const current =
                getOrCreateProgress(
                  request.user.id,
                  concept
                );

              const increase =
                personalizedIncrease(
                  current,
                  {
                    attempts: attempts,
                    hints: hints,
                    seconds: seconds
                  }
                );

              const count =
                current.solvedCount + 1;

              function newAverage(
                oldAverage,
                value
              ) {
                return Number(
                  (
                    (
                      oldAverage *
                        current.solvedCount +
                      value
                    ) /
                    count
                  ).toFixed(2)
                );
              }

              db.prepare(`
                UPDATE concept_progress
                SET
                  level = level + 1,
                  challenge_rating = ?,
                  solved_count = ?,
                  average_time = ?,
                  average_attempts = ?,
                  average_hints = ?,
                  last_context = ?,
                  updated_at =
                    CURRENT_TIMESTAMP
                WHERE user_id = ?
                  AND concept = ?
              `).run(
                Number(
                  (
                    current.challengeRating +
                    increase
                  ).toFixed(2)
                ),
                count,
                newAverage(
                  current.averageTime,
                  seconds
                ),
                newAverage(
                  current.averageAttempts,
                  attempts
                ),
                newAverage(
                  current.averageHints,
                  hints
                ),
                String(
                  request.body.context || ""
                ),
                request.user.id,
                concept
              );
            }
          );

        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        console.error("Could not save completed problem:", error);

        return response.status(500).json({
          error: "The server could not save this result."
        });
    }

    response.json({
        message:
          "Correct! Level increased.",

        progress: getProgressProfile(
          request.user.id,
          concepts
        )
      });
    }
);
}

function personalizedIncrease(
  progress,
  result
) {
  let increase = 0.25;

  if (result.attempts === 1) {
    increase += 0.35;
  } else if (result.attempts === 2) {
    increase += 0.2;
  } else if (result.attempts === 3) {
    increase += 0.1;
  }

  if (result.hints === 0) {
    increase += 0.25;
  } else if (result.hints === 1) {
    increase += 0.1;
  }

  if (
    progress.averageTime > 0 &&
    result.seconds < progress.averageTime
  ) {
    increase += 0.15;
  }

  return increase;
}

function getOrCreateProgress(
  userId,
  concept
) {
  db.prepare(`
    INSERT OR IGNORE
    INTO concept_progress (
      user_id,
      concept
    )
    VALUES (?, ?)
  `).run(
    userId,
    concept
  );

  return db.prepare(`
    SELECT
      concept,
      level,
      challenge_rating
        AS challengeRating,
      solved_count
        AS solvedCount,
      average_time
        AS averageTime,
      average_attempts
        AS averageAttempts,
      average_hints
        AS averageHints,
      last_context
        AS lastContext
    FROM concept_progress
    WHERE user_id = ?
      AND concept = ?
  `).get(
    userId,
    concept
  );
}

export function getProgressProfile(
  userId,
  concepts
) {
  const selected = concepts.map(
    function(concept) {
      return getOrCreateProgress(
        userId,
        concept
      );
    }
  );

  const weakest = selected.reduce(
    function(lowest, item) {
      return (
        item.challengeRating <
        lowest.challengeRating
      )
        ? item
        : lowest;
    }
  );

  const learned = db.prepare(`
    SELECT concept, level
    FROM concept_progress
    WHERE user_id = ?
      AND solved_count > 0
    ORDER BY level DESC
  `).all(userId);

  return {
    concepts: selected,

    learningLevel: Math.min(
      ...selected.map(function(item) {
        return item.level;
      })
    ),

    challengeRating:
      weakest.challengeRating,

    controllingConcept:
      weakest.concept,

    previouslyLearnedConcepts:
      learned
        .filter(function(item) {
          return !concepts.includes(
            item.concept
          );
        })
        .slice(0, 5)
  };
}