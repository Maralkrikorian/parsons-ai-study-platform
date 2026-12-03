<div align="center">
  <h1>PARSONS AI STUDY PLATFORM</h1>
  <p><strong>Personalized programming practice with AI-generated Parsons puzzles</strong></p>
  <p>
    <img src="https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
    <img src="https://img.shields.io/badge/Node.js-22%2B-43853D?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
    <img src="https://img.shields.io/badge/Express-Server-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express">
    <img src="https://img.shields.io/badge/Google_Gemini-AI_Generation-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini">
    <img src="https://img.shields.io/badge/SQLite-Progress_Storage-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite">
  </p>
</div>

A full-stack learning app where students practice programming by arranging and indenting code blocks. Choose concepts and contexts, solve personalized Python puzzles, and track your progress over time.

**Hosted Link:** Run locally by following the setup instructions below.

## Project Overview

The Parsons AI Study Platform combines the two-dimensional Parsons puzzle format with AI-generated practice. Each puzzle asks learners to put code fragments in the correct order and indentation. Google Gemini generates new problem scenarios, while the app records practice history and adjusts challenge levels based on learner progress.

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

### 3) Accounts and Progress Tracking

- Create an account and sign in to save your work.
- Review past problems and learning history.
- Track progress by programming concept.
- Build toward more challenging practice as you improve.

### 4) Parsons Examples

The repository also includes standalone examples for Python, Java, pseudocode, and other Parsons interface behaviors. These examples are in the `examples/` directory.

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
