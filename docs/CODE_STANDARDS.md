# Roamify Code Formatting & Linting Standards

This document establishes the project-wide code formatting, linting, and quality rules for Roamify. All contributors, agents, and CI pipelines must adhere to these standards.

---

## 1. Global Editor Configuration (`.editorconfig`)

A root [`.editorconfig`](file:///.editorconfig) enforces universal file standards across all IDEs and text editors:

- **Character Set:** `UTF-8`
- **Line Endings:** `LF` (`\n`) — Windows CRLF is automatically converted
- **Trailing Whitespace:** Automatically trimmed on save
- **Final Newline:** Always insert a trailing newline at end of file
- **Indentation:**
  - Java & XML: 4 spaces
  - TypeScript, JavaScript, CSS, JSON, YAML: 2 spaces
  - Markdown: 2 spaces

---

## 2. Backend Standards (Java 21 / Spring Boot 3.3.5)

### Backend Tooling & Automation

- **Spotless Maven Plugin:** Automates import ordering, removes unused imports, trims trailing whitespace, and enforces 4-space indentation.
- **Bound Execution:** Spotless runs automatically during `mvn compile` and `mvn test`.

### Backend Commands

- **Check formatting:**

  ```bash
  mvn spotless:check -f backend/pom.xml
  ```

- **Automatically fix formatting:**

  ```bash
  mvn spotless:apply -f backend/pom.xml
  ```

### Java Code Guidelines

- **Imports:** Standard Java order; no wildcard imports (`import java.util.*` is forbidden).
- **Constructors & POJOs:** For Java 25 / 21 compatibility, domain entities and services avoid Lombok annotation processing and provide standard handwritten constructors, getters, setters, and factory methods. DTOs use immutable Java records.
- **Layering within Domain Features:** Follow the standardized package structure:
  - `com.roamify.<domain>.entity`
  - `com.roamify.<domain>.repository`
  - `com.roamify.<domain>.service`
  - `com.roamify.<domain>.controller`
  - `com.roamify.<domain>.dto`

---

## 3. Frontend Standards (React 18 / TypeScript 5 / Tailwind CSS)

### Frontend Tooling & Automation

- **ESLint 9/10 (Flat Config):** Enforces TypeScript typing hygiene, React Hooks correctness (`react-hooks/rules-of-hooks`), and browser globals.
- **Prettier 3:** Formats code consistently with single quotes, semicolons, and 100-character print width.
- **Prettier Tailwind Plugin:** Automatically sorts Tailwind utility classes consistently in JSX/TSX class attributes.

### Configuration Files

- [`frontend/eslint.config.js`](file:///frontend/eslint.config.js)
- [`frontend/.prettierrc`](file:///frontend/.prettierrc)
- [`frontend/.prettierignore`](file:///frontend/.prettierignore)

### Frontend Commands

- **Run linter:**

  ```bash
  npm --prefix frontend run lint
  ```

- **Auto-fix linter issues:**

  ```bash
  npm --prefix frontend run lint:fix
  ```

- **Check formatting:**

  ```bash
  npm --prefix frontend run format:check
  ```

- **Auto-format code:**

  ```bash
  npm --prefix frontend run format
  ```

---

## 4. Unified Monorepo Root Commands

The root [`package.json`](file:///package.json) provides single-entrypoint commands that execute across the entire project:

| Command | Action |
| :--- | :--- |
| `npm run lint` | Runs frontend ESLint and backend Spotless checks |
| `npm run lint:fix` | Automatically fixes frontend ESLint errors and applies backend Spotless formatting |
| `npm run format` | Auto-formats frontend (Prettier) and backend (Spotless) |
| `npm run format:check` | Verifies formatting across frontend and backend |
| `npm run test` | Builds frontend and executes all backend unit/integration tests |

---

## 5. Pre-Commit / CI Quality Gate

Before opening a pull request or requesting task sign-off, verify:

1. `npm run lint` exits with code 0 (no lint errors).
2. `npm run format:check` exits with code 0 (all files follow formatting style).
3. `npm run test` exits with code 0 (all tests pass and build succeeds).
