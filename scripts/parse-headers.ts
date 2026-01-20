/**
 * Parse Tracktion Engine headers to extract API documentation.
 * 
 * Usage: npm run parse-headers -- --te-path=/path/to/tracktion_engine
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, basename } from "path";

interface ClassDoc {
  name: string;
  description: string;
  header: string;
  methods: MethodDoc[];
  properties: PropertyDoc[];
  namespace?: string;
}

interface MethodDoc {
  name: string;
  signature: string;
  description: string;
}

interface PropertyDoc {
  name: string;
  type: string;
  description: string;
}

// Get TE path from args or use default
const args = process.argv.slice(2);
let tePath = args.find(a => a.startsWith("--te-path="))?.split("=")[1];

if (!tePath) {
  // Try common locations
  const possiblePaths = [
    "./tracktion_engine",
    "../tracktion_engine",
    "../../magda/third_party/tracktion_engine",
  ];
  
  for (const p of possiblePaths) {
    try {
      statSync(p);
      tePath = p;
      break;
    } catch {}
  }
}

if (!tePath) {
  console.error("Tracktion Engine path not found. Clone it first:");
  console.error("  git clone https://github.com/Tracktion/tracktion_engine.git");
  console.error("Or specify path: npm run parse-headers -- --te-path=/path/to/te");
  process.exit(1);
}

console.log(`Parsing headers from: ${tePath}`);

const modulesPath = join(tePath, "modules/tracktion_engine");
const classes: ClassDoc[] = [];

// Key directories to scan
const dirsToScan = [
  "model/edit",
  "model/tracks", 
  "model/clips",
  "playback",
  "plugins",
  "utilities",
];

function extractDoxygenComment(content: string, pos: number): string {
  // Look backwards for /** ... */ or /// comments
  const before = content.slice(Math.max(0, pos - 2000), pos);
  
  // Try block comment /** ... */
  const blockMatch = before.match(/\/\*\*([^]*?)\*\/\s*$/);
  if (blockMatch) {
    return blockMatch[1]
      .split("\n")
      .map(line => line.replace(/^\s*\*\s?/, "").trim())
      .filter(line => !line.startsWith("@"))
      .join(" ")
      .trim();
  }
  
  // Try line comments ///
  const lines = before.split("\n").reverse();
  const commentLines: string[] = [];
  for (const line of lines) {
    const match = line.match(/^\s*\/\/\/\s*(.*)$/);
    if (match) {
      commentLines.unshift(match[1].trim());
    } else if (line.trim() && !line.match(/^\s*$/)) {
      break;
    }
  }
  
  return commentLines.join(" ").trim();
}

function parseHeader(filePath: string, relativePath: string) {
  const content = readFileSync(filePath, "utf-8");
  const fileName = basename(filePath, ".h");
  
  // Find class declarations
  const classRegex = /(?:class|struct)\s+(?:JUCE_API\s+)?(\w+)(?:\s*:\s*(?:public|private|protected)\s+[\w:,\s]+)?\s*\{/g;
  
  let match;
  while ((match = classRegex.exec(content)) !== null) {
    const className = match[1];
    
    // Skip internal/private classes
    if (className.startsWith("_") || className.includes("Impl")) continue;
    
    const classDesc = extractDoxygenComment(content, match.index);
    
    // Find methods in class
    const classStart = match.index;
    let braceCount = 0;
    let classEnd = classStart;
    let inClass = false;
    
    for (let i = classStart; i < content.length; i++) {
      if (content[i] === "{") {
        braceCount++;
        inClass = true;
      } else if (content[i] === "}") {
        braceCount--;
        if (inClass && braceCount === 0) {
          classEnd = i;
          break;
        }
      }
    }
    
    const classBody = content.slice(classStart, classEnd);
    const methods: MethodDoc[] = [];
    
    // Find method declarations (simplified)
    const methodRegex = /(?:virtual\s+)?(?:static\s+)?(?:const\s+)?[\w:<>,\s\*&]+\s+(\w+)\s*\([^)]*\)\s*(?:const)?\s*(?:override)?\s*(?:noexcept)?\s*(?:=\s*0)?\s*;/g;
    
    let methodMatch;
    while ((methodMatch = methodRegex.exec(classBody)) !== null) {
      const methodName = methodMatch[1];
      
      // Skip constructors, destructors, operators
      if (methodName === className || methodName.startsWith("~") || methodName.startsWith("operator")) continue;
      
      const methodDesc = extractDoxygenComment(classBody, methodMatch.index);
      const signature = methodMatch[0].replace(/\s+/g, " ").trim().replace(/;$/, "");
      
      methods.push({
        name: methodName,
        signature,
        description: methodDesc || "No description available.",
      });
    }
    
    if (methods.length > 0 || classDesc) {
      classes.push({
        name: className,
        description: classDesc || `${className} class from Tracktion Engine.`,
        header: `tracktion_engine/${relativePath}`,
        methods: methods.slice(0, 50), // Limit methods
        properties: [],
        namespace: "tracktion",
      });
    }
  }
}

// Scan directories
for (const dir of dirsToScan) {
  const fullPath = join(modulesPath, dir);
  
  try {
    const files = readdirSync(fullPath);
    
    for (const file of files) {
      if (file.endsWith(".h")) {
        const filePath = join(fullPath, file);
        parseHeader(filePath, `${dir}/${file}`);
      }
    }
  } catch (e) {
    console.warn(`Skipping ${dir}: not found`);
  }
}

// Sort by name
classes.sort((a, b) => a.name.localeCompare(b.name));

// Write output
const outputPath = join(process.cwd(), "src/data/api.json");
writeFileSync(outputPath, JSON.stringify(classes, null, 2));

console.log(`Parsed ${classes.length} classes`);
console.log(`Written to ${outputPath}`);
