// tools/scripts/_lib/reporter.mjs
var Reporter = class {
  /** @param {string} title - Validator display name */
  constructor(title) {
    this.title = title;
    this.errors = 0;
    this.warnings = 0;
    this.infos = 0;
    this.checked = 0;
    this.findings = [];
  }
  header() {
    console.log(`
\u{1F50D} ${this.title}
`);
  }
  /** Count an item as checked */
  tick() {
    this.checked++;
  }
  /**
   * Record a structured finding for JSON output. Optional: callers using only
   * legacy error/warn helpers do not need to call this.
   * @param {{ check?: string, ruleId?: string, severity: "error"|"warn"|"info", file: string, message: string, sourceUrl?: string, line?: number }} f
   */
  record(f) {
    this.findings.push({ check: this.title, ...f });
  }
  error(location, msg) {
    if (msg === void 0) {
      console.error(`  \u274C ${location}`);
    } else {
      console.error(`  \u274C ${location}: ${msg}`);
    }
    this.errors++;
  }
  /** GitHub Actions annotation format */
  errorAnnotation(file, msg) {
    console.log(`::error file=${file}::${msg}`);
    this.errors++;
  }
  warn(location, msg) {
    if (msg === void 0) {
      console.warn(`  \u26A0\uFE0F  ${location}`);
    } else {
      console.warn(`  \u26A0\uFE0F  ${location}: ${msg}`);
    }
    this.warnings++;
  }
  warnAnnotation(file, msg) {
    console.log(`::warning file=${file}::${msg}`);
    this.warnings++;
  }
  info(location, msg) {
    if (msg === void 0) {
      console.log(`  \u2139\uFE0F  ${location}`);
    } else {
      console.log(`  \u2139\uFE0F  ${location}: ${msg}`);
    }
    this.infos++;
  }
  ok(location, msg) {
    if (msg === void 0) {
      console.log(`  \u2705 ${location}`);
    } else {
      console.log(`  \u2705 ${location}: ${msg}`);
    }
  }
  /** Print check/description as pass or fail based on condition */
  check(description, condition, severity = "error") {
    this.checked++;
    if (condition) {
      this.ok(description);
    } else if (severity === "warn") {
      this.warn(description);
    } else {
      this.error(description);
    }
  }
  separator() {
    console.log(`
${"\u2500".repeat(50)}`);
  }
  summary(_label) {
    this.separator();
    const parts = [];
    if (this.checked > 0) parts.push(`Checked: ${this.checked}`);
    parts.push(`Errors: ${this.errors}`);
    parts.push(`Warnings: ${this.warnings}`);
    console.log(parts.join(" | "));
  }
  /** Print final pass/fail and exit with appropriate code */
  exitOnError(passMsg, failMsg) {
    if (this.errors > 0) {
      console.log(`
\u274C ${failMsg || `${this.errors} error(s) found`}`);
      process.exit(1);
    }
    if (this.warnings > 0) {
      console.log(`
\u26A0\uFE0F  Passed with ${this.warnings} warning(s)`);
    } else {
      console.log(`
\u2705 ${passMsg || `${this.title} passed`}`);
    }
  }
};

export {
  Reporter
};
