import crypto from "node:crypto";
import path from "node:path";
import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

import {
  getProgressProfile,
  optionalAuth,
  registerAccountRoutes,
  requireAuth
} from "./account-db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.GEMINI_API_KEY) {
  console.error(
    "GEMINI_API_KEY is missing from the .env file."
  );

  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.use(
  express.json({
    limit: "100kb"
  })
);

// Check whether the current request belongs
// to a logged-in account.
app.use(optionalAuth);

// Adds registration, login, logout,
// and progress routes.
registerAccountRoutes(app);

// Only make the browser files public.
// This prevents visitors from downloading
// server.js, account-db.js, or the database.
app.use(
  "/examples",
  express.static("examples")
);

app.use(
  "/personalized",
  express.static("personalized")
);

app.use(
  "/lib",
  express.static("lib")
);

app.get(
  "/parsons.js",
  function(request, response) {
    response.sendFile(
      path.resolve("parsons.js")
    );
  }
);

app.get(
  "/parsons.css",
  function(request, response) {
    response.sendFile(
      path.resolve("parsons.css")
    );
  }
);

app.get(
  "/",
  function(request, response) {
    response.redirect(
      "/examples/parsons.html"
    );
  }
);
function validateGeneratedPython(code) {
  if (typeof code !== "string" || code.trim() === "") {
    throw new Error("Gemini returned empty Python code.");
  }

  // Parsons blocks can break escaped newlines inside Python strings.
  if (/\\[nrt]/.test(code)) {
    throw new Error(
      "Generated code contains an unsupported escape sequence."
    );
  }

  const lines = code.split(/\r?\n/);

  for (const line of lines) {
    let singleQuotes = 0;
    let doubleQuotes = 0;
    let escaped = false;

    for (const character of line) {
      if (escaped) {
        escaped = false;
        continue;
      }

      if (character === "\\") {
        escaped = true;
        continue;
      }

      if (character === "'") {
        singleQuotes += 1;
      } else if (character === '"') {
        doubleQuotes += 1;
      }
    }

    if (singleQuotes % 2 !== 0 || doubleQuotes % 2 !== 0) {
      throw new Error(
        "Generated code contains an unfinished Python string."
      );
    }
  }

  return code.trim();
}
app.post(
  "/api/generate-puzzle",
  requireAuth,
  async function(request, response) {
    try {
      const {
        concept,
        context,
        topic,
        variationSeed,
        recentProblems,
        problemStyle,
        inputShape,
        solutionGoal
      } = request.body;

      const selectedConcepts =
        Array.isArray(concept)
          ? [
              ...new Set(
                concept
                  .map(String)
                  .filter(Boolean)
              )
            ]
          : concept
            ? [String(concept)]
            : [];

      if (
        selectedConcepts.length === 0
      ) {
        return response
          .status(400)
          .json({
            error:
              "Select at least one " +
              "programming concept."
          });
      }

      const selectedContext =
        String(
          context ||
          topic ||
          "school"
        );

      /*
       * The level and challenge rating come
       * from the logged-in user's database
       * progress. The browser cannot choose
       * or fake its own level.
       */
      const learner =
        getProgressProfile(
          request.user.id,
          selectedConcepts
        );

      const rating = Math.max(
        1,
        Number(
          learner.challengeRating
        ) || 1
      );

      const level = Math.max(
        1,
        Number(
          learner.learningLevel
        ) || 1
      );

      /*
       * Code length stops growing after a
       * reasonable size. Higher levels get
       * harder through reasoning instead of
       * producing enormous programs.
       */
      const preferredMinimum =
        Math.min(
          12,
          3 + Math.floor(rating / 2)
        );

      const preferredMaximum =
        Math.min(
          18,
          preferredMinimum + 5
        );

      const preferredDistractors =
        Math.min(
          5,
          Math.floor(
            (rating - 1) / 2
          )
        );

      const previousProblems =
        Array.isArray(recentProblems)
          ? recentProblems
              .slice(-8)
              .map(function(problem) {
                return (
                  "- " +
                  problem.title +
                  ": " +
                  problem.prompt
                );
              })
              .join("\n")
          : "None";

      const priorSkills =
        learner
          .previouslyLearnedConcepts
          .length > 0
          ? learner
              .previouslyLearnedConcepts
              .map(function(item) {
                return (
                  item.concept +
                  " (level " +
                  item.level +
                  ")"
                );
              })
              .join(", ")
          : "None yet";

      const prompt = `
Create one original personalized Python Parsons problem.

Learner:
- Unlimited learning level: ${level}
- Adaptive challenge rating: ${rating.toFixed(2)}
- Primary selected concepts: ${selectedConcepts.join(", ")}
- Weakest or newest controlling concept: ${learner.controllingConcept}
- Previously learned concepts available for reinforcement: ${priorSkills}
- Learner-selected context: ${selectedContext}
- Variation ID: ${variationSeed || crypto.randomUUID()}
- Required problem structure: ${problemStyle || "multi-step reasoning"}
- Preferred input type: ${inputShape || "appropriate data"}
- Required result type: ${solutionGoal || "a meaningful result"}

Personalization rules:
- Create the next step after this learner's current challenge rating.
- There is no maximum level.
- Make the problem only a little harder than the previous successful level.
- Increase challenge through reasoning depth, dependencies, abstraction,
  state changes, and distractor quality.
- Do not make the problem harder only by adding more code lines.
- If several concepts are selected, let the weakest or newest concept
  control the challenge.
- Use stronger selected concepts as supporting knowledge.
- When appropriate, reinforce one previously learned concept without
  making it the main learning target.

Puzzle preferences:
- Prefer ${preferredMinimum} to ${preferredMaximum} correct code blocks.
- Prefer ${preferredDistractors} believable distractor blocks.
- These counts are preferences, not strict rejection rules.
- Use two spaces for each indentation level.
- Never use tabs.
- Put one logical Python statement on each line.
- End every incorrect line with #distractor.
- Include an explanation for every distractor.
- Do not include Markdown code fences.
- Do not include explanations inside the code.
- Every selected primary concept must be genuinely required.
- Never use \n, \t, or other backslash escape sequences inside Python strings.
- Never place a physical line break inside a quoted Python string.
- If output requires multiple lines, use separate print statements.
- Every generated code block must be valid Python by itself.

Variety rules:
- Do not reuse the algorithm of a recent problem.
- Do not merely change names, values, or the theme.
- Vary between transforming, searching, validating, constructing,
  comparing, reorganizing, simulating, accumulating, and tracking state.
- Avoid repeatedly using a counter plus threshold condition pattern.

Recent problems to avoid repeating:
${previousProblems}

Return only valid JSON matching the response schema.
`;

      const puzzleSchema = {
        type: "object",

        properties: {
          title: {
            type: "string"
          },

          prompt: {
            type: "string"
          },

          code: {
            type: "string",

            description:
              "Python code with one " +
              "block per line. " +
              "Distractors end with " +
              "#distractor."
          },

          conceptsUsed: {
            type: "array",

            items: {
              type: "string"
            }
          },

          distractorCount: {
            type: "integer"
          },

          context: {
            type: "string"
          },

          difficulty: {
            type: "string"
          },

          distractorExplanations: {
            type: "array",

            items: {
              type: "object",

              properties: {
                code: {
                  type: "string"
                },

                explanation: {
                  type: "string"
                }
              },

              required: [
                "code",
                "explanation"
              ]
            }
          }
        },

        required: [
          "title",
          "prompt",
          "code",
          "conceptsUsed",
          "distractorCount",
          "context",
          "difficulty",
          "distractorExplanations"
        ]
      };

    let puzzle;
    let lastError;

    for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
        const retryPrompt = `
    ${prompt}

    Generation attempt: ${attempt}

    Python safety requirements:
    - Return syntactically valid and executable Python.
    - Never use \\n, \\t, or \\r inside Python strings.
    - Never put a physical line break inside a quoted string.
    - Use separate print() statements for multiple output lines.
    - Every code block must be a complete Python statement.
    `;

        const interaction = await ai.interactions.create({
        model:
            process.env.GEMINI_MODEL ||
            "gemini-2.5-flash",
        input: retryPrompt,

        response_format: {
            type: "text",
            mime_type: "application/json",
            schema: puzzleSchema
        }
        });

        const candidate = JSON.parse(interaction.output_text);

        if (!candidate.title || !candidate.prompt || !candidate.code) {
        throw new Error("Gemini returned an incomplete puzzle.");
        }

        candidate.code = candidate.code
        .replace(/^```python\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

        candidate.code = validateGeneratedPython(candidate.code);

        puzzle = candidate;
        break;
    } catch (error) {
        lastError = error;

        console.warn(
        `Rejected Gemini attempt ${attempt}:`,
        error.message
        );
    }
    }

    if (!puzzle) {
    throw new Error(
        "Gemini failed to produce valid Python after 3 attempts: " +
        (lastError?.message || "Unknown validation error.")
    );
    }
        if (/\\[nrt]/.test(puzzle.code)) {
            throw new Error(
                "Gemini used a forbidden escape " +
                "sequence inside the Python code."
            );
        }
      const lines = puzzle.code
        .split(/\r?\n/)
        .filter(function(line) {
          return line.trim();
        });
      function countUnescapedQuotes(
        line,
        quote
        ) {
        let count = 0;

        for (
            let index = 0;
            index < line.length;
            index += 1
        ) {
            if (
            line[index] === quote &&
            line[index - 1] !== "\\"
            ) {
            count += 1;
            }
        }

        return count;
        }

        const hasBrokenString =
        lines.some(function(line) {
            const singleQuotes =
            countUnescapedQuotes(
                line,
                "'"
            );

            const doubleQuotes =
            countUnescapedQuotes(
                line,
                '"'
            );

            return (
            singleQuotes % 2 !== 0 ||
            doubleQuotes % 2 !== 0
            );
        });

        if (hasBrokenString) {
        throw new Error(
            "Gemini generated an unfinished " +
            "Python string."
        );
        }  
      const correctLines =
        lines.filter(function(line) {
          return !/#distractor\s*$/
            .test(line);
        });

      if (correctLines.length < 3) {
        throw new Error(
          "Gemini generated too few " +
          "usable code blocks."
        );
      }

      const distractorLines =
        lines.filter(function(line) {
          return /#distractor\s*$/
            .test(line);
        });

      puzzle.puzzleId =
        crypto.randomUUID();

      puzzle.distractorCount =
        distractorLines.length;

      puzzle.conceptsUsed =
        selectedConcepts;

      puzzle.context =
        selectedContext;

      puzzle.difficulty =
        "Level " + level;

      puzzle.learningLevel =
        level;

      puzzle.challengeRating =
        rating;

      puzzle.generatedBy =
        "gemini";

      console.log(
        "Gemini generated level " +
        level +
        ":",
        puzzle.title
      );

      response.json(puzzle);
    } catch (error) {
      console.error(
        "Gemini generation error:",
        error
      );

      response
        .status(500)
        .json({
          error:
            "Gemini could not " +
            "generate a problem.",

          details:
            error.message
        });
    }
  }
);

app.use(
  function(
    error,
    request,
    response,
    next
  ) {
    console.error(
      "Server error:",
      error
    );

    if (response.headersSent) {
      return next(error);
    }

    response
      .status(500)
      .json({
        error:
          "The server encountered " +
          "an unexpected error."
      });
  }
);

app.listen(
  PORT,
  function() {
    console.log(
      "Parsons project running at " +
      `http://localhost:${PORT}`
    );

    console.log(
      "Open " +
      `http://localhost:${PORT}` +
      "/examples/parsons.html"
    );
  }
);