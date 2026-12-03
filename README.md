<div align="center">
  <h1>PARSONS AI STUDY PLATFORM</h1>
  <p><strong>Personalized Python practice with AI-generated Parsons puzzles</strong></p>
  <p>
    <img src="https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
    <img src="https://img.shields.io/badge/Node.js-22%2B-43853D?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
    <img src="https://img.shields.io/badge/Express-Backend-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express">
    <img src="https://img.shields.io/badge/Google_Gemini-AI_Generation-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini">
    <img src="https://img.shields.io/badge/SQLite-Progress_Storage-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite">
  </p>
</div>

## Overview

The Parsons AI Study Platform is a full-stack programming practice website. It combines two-dimensional Parsons puzzles with AI-generated Python exercises: learners arrange code blocks, set their indentation, remove distractors, and run the resulting program.

Instead of repeating a fixed set of exercises, learners choose programming concepts and a scenario context. The app asks Google Gemini to generate a new problem and uses saved progress to personalize later challenges. Accounts, puzzle history, and concept progress are stored in a local SQLite database.

## Website Walkthrough

1. **Choose what to practice.** Sign in, select one or more programming concepts, and choose a context for the puzzle.
2. **Get a personalized problem.** The server builds a prompt from the selected concepts, context, and saved learner progress, then requests an original problem from Gemini.
3. **Build the program.** Arrange and indent the code blocks in the workspace. Move distractor blocks out of the solution.
4. **Check your reasoning.** Submit the arrangement for feedback, request up to three progressive hints, or run the solution to inspect its output.
5. **Review and improve.** After a correct answer, review explanations for the code lines and distractors. Completion is saved to your account and updates progress for the selected concepts.
6. **Return to your progress page.** Review concept levels and revisit your past problems.

## Screenshots

A look at the main pages and learning flow in the Parsons AI Study Platform.

### Study Workspace

Choose concepts and a context, then arrange the code blocks to solve a generated problem.

<p align="center">
  <img
    src="https://github.com/user-attachments/assets/996c2bc9-76ea-4fc2-8af4-c0ed7a8a1fcb"
    alt="Parsons study workspace with concept and context selectors"
    width="90%"
  />
</p>

### Answer Feedback

Review feedback, expected output, and explanations after working through a problem.

<p align="center">
  <img
    src="https://github.com/user-attachments/assets/5da15d3d-16c0-48de-a59b-8fd146e31315"
    alt="Parsons answer feedback screenshot"
    width="49%"
  />
  <img
    src="https://github.com/user-attachments/assets/ef3b5bdc-19ab-400e-9e77-9c8c91aaccd0"
    alt="Parsons answer explanation screenshot"
    width="49%"
  />
</p>

### Progress Dashboard

Review concept levels and previously completed problems.

<p align="center">
  <img
    src="https://github.com/user-attachments/assets/e808a304-1d7e-4b4b-880e-d5237a2c4938"
    alt="Learner progress dashboard"
    width="90%"
  />
</p>

### Sign In and Account Creation

Sign in or create an account to save learning progress.

<p align="center">
  <img
    src="https://github.com/user-attachments/assets/60e31d1e-48dd-485e-b9ac-a313dddabcf1"
    alt="Sign-in and account creation screen"
    width="90%"
  />
</p>


## System Features

### 1) Personalized Problem Generation

- Generate Python Parsons puzzles with Google Gemini.
- Select one or more programming concepts to practice together.
- Choose a context for the problem scenario.
- Receive a different problem as practice continues.

### 2) Interactive Learning Tools

- Arrange and indent code blocks in the puzzle workspace.
- Identify and remove distractor blocks.
- Use hints when you get stuck.
- Submit an answer and review feedback and explanations.

### 3) Hints, Execution, and Explanations

- Use up to three progressively helpful hints.
- Run the correct solution and compare its output with the learner's program.
- Review explanations for solution lines, programming concepts, and distractor blocks.
- Track attempts, hint use, and elapsed time for each problem.
  
### 4) Accounts and Progress Tracking

- Create an account, sign in, and continue practicing under a saved profile.
- Track progress separately by programming concept.
- Increase a concept's level after correctly completing a problem.
- Review previously completed questions and solutions from the progress page.
- Keep account and learning records in SQLite on the server running the app.

### 5) Parsons Examples

The repository also includes standalone examples for Python, Java, pseudocode, and other Parsons interface behaviors. These examples are in the `examples/` directory.

### 6) How It Works
<img width="581" height="149" alt="image" src="https://github.com/user-attachments/assets/ea664b71-5df3-4e6d-b1a9-580c57ec36b1" />

## Technologies

### Frontend

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

### Backend

![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)

### Database and Tools

![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)

## Hosting Locally

### Prerequisites

- Git
- Node.js 22 or newer (the server uses the built-in `node:sqlite` module)
- A Google Gemini API key

### Clone the Repository

```bash
git clone https://github.com/Maralkrikorian/parsons-ai-study-platform.git
cd parsons-ai-study-platform
