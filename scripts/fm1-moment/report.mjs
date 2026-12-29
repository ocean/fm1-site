// The weekly refresh's report, cut to fit a pull request's description.

// GitHub refuses a description over 65,536 characters. This counts bytes, which are never fewer,
// and leaves room for the workflow's introduction.
export const longestDescription = 60_000;

// The report as it is when it fits. Otherwise as many whole lines as fit, under a note of how many
// were left out and where the full report is.
export function fitDescription(report, fullReport, maximumBytes = longestDescription) {
  if (Buffer.byteLength(report) <= maximumBytes) return report;
  const lines = report.trimEnd().split("\n");
  const noteFor = (leftOut) =>
    `This report is too long for a pull request, so its last ${leftOut} lines are left out. ${fullReport} has all of it.\n\n`;
  // The note is longest when every line is left out.
  let bytes = Buffer.byteLength(noteFor(lines.length));
  let kept = 0;
  while (kept < lines.length) {
    bytes += Buffer.byteLength(`${lines[kept]}\n`);
    if (bytes > maximumBytes) break;
    kept += 1;
  }
  return `${noteFor(lines.length - kept)}${lines.slice(0, kept).join("\n")}\n`;
}
