import fs from "fs";

function escapeCsvValue(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function writeCsv(
  filePath: string,
  totals: Map<string, number>
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const stream = fs.createWriteStream(filePath);
    stream.on("error", reject);
    stream.write("Department Name,Total Number of Sales\n");

    for (const [department, total] of totals.entries()) {
      const line = `${escapeCsvValue(department)},${total}\n`;
      stream.write(line);
    }

    stream.end();
    stream.on("finish", resolve);
  });
}
