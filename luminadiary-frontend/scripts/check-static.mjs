import * as fs from "fs";
import * as path from "path";

const errors = [];

// Check for SSR/ISR/Edge/API Route violations
function checkForbiddenPatterns(dir) {
  const forbiddenDirs = ["app/api", "pages/api"];
  const forbiddenFiles = [
    "getServerSideProps",
    "getStaticProps",
    "getInitialProps",
    "middleware",
  ];
  const forbiddenImports = [
    "next/headers",
    "next/cookies",
    "server-only",
    "cookies()",
    "headers()",
  ];

  function walkDir(currentDir) {
    if (!fs.existsSync(currentDir)) {
      return;
    }
    const files = fs.readdirSync(currentDir);

    for (const file of files) {
      const filePath = path.join(currentDir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        // Check for forbidden directories
        const relativePath = path.relative(process.cwd(), filePath);
        if (forbiddenDirs.some((dir) => relativePath.includes(dir))) {
          errors.push(`Forbidden directory found: ${relativePath}`);
        }
        walkDir(filePath);
      } else if (file.endsWith(".ts") || file.endsWith(".tsx")) {
        const content = fs.readFileSync(filePath, "utf-8");
        const relativePath = path.relative(process.cwd(), filePath);

        // Check for forbidden patterns
        for (const pattern of forbiddenFiles) {
          if (content.includes(pattern)) {
            errors.push(
              `Forbidden pattern "${pattern}" found in: ${relativePath}`
            );
          }
        }

        // Check for forbidden imports
        for (const importPattern of forbiddenImports) {
          if (content.includes(importPattern)) {
            errors.push(
              `Forbidden import "${importPattern}" found in: ${relativePath}`
            );
          }
        }

        // Check for dynamic routes without generateStaticParams
        if (file.includes("[") && file.includes("]")) {
          const dirPath = path.dirname(filePath);
          const paramFile = path.join(dirPath, "generateStaticParams.ts");
          const paramFile2 = path.join(dirPath, "generateStaticParams.tsx");
          if (!fs.existsSync(paramFile) && !fs.existsSync(paramFile2)) {
            // Check if generateStaticParams is in the same file
            if (!content.includes("generateStaticParams")) {
              errors.push(
                `Dynamic route ${relativePath} must have generateStaticParams`
              );
            }
          }
        }
      }
    }
  }

  walkDir(dir);
}

// Check next.config.ts for static export
function checkNextConfig() {
  const configPath = path.join(process.cwd(), "next.config.ts");
  if (!fs.existsSync(configPath)) {
    errors.push("next.config.ts not found");
    return;
  }

  const content = fs.readFileSync(configPath, "utf-8");
  if (!content.includes("output: 'export'") && !content.includes('output: "export"')) {
    errors.push("next.config.ts must include output: 'export'");
  }
  if (
    !content.includes("unoptimized: true") ||
    !content.includes("images:")
  ) {
    errors.push("next.config.ts must include images.unoptimized: true");
  }
  if (!content.includes("trailingSlash: true")) {
    errors.push("next.config.ts must include trailingSlash: true");
  }
}

// Run checks
console.log("Checking static export compliance...\n");

checkNextConfig();

const appDir = path.join(process.cwd(), "app");
const pagesDir = path.join(process.cwd(), "pages");

if (fs.existsSync(appDir)) {
  checkForbiddenPatterns(appDir);
}

if (fs.existsSync(pagesDir)) {
  checkForbiddenPatterns(pagesDir);
}

if (errors.length > 0) {
  console.error("❌ Static export check failed:\n");
  errors.forEach((error) => console.error(`  - ${error}`));
  process.exit(1);
} else {
  console.log("✅ Static export check passed!");
}

