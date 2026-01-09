import fs from "fs";

export async function writeCsv(
  filePath: string,
  headers: string[],
  rows: string[][]
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const stream = fs.createWriteStream(filePath);
    stream.on("error", reject);
    stream.write(`${headers.join(",")}\n`);

    for (const row of rows) {
      stream.write(`${row.join(",")}\n`);
    }

    stream.end();
    stream.on("finish", resolve);
  });
}

export async function writeCsvRows(
  filePath: string,
  headers: string[],
  rowCount: number,
  rowFactory: (index: number) => string[]
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const stream = fs.createWriteStream(filePath);
    stream.on("error", reject);
    stream.write(`${headers.join(",")}\n`);

    for (let i = 0; i < rowCount; i += 1) {
      stream.write(`${rowFactory(i).join(",")}\n`);
    }

    stream.end();
    stream.on("finish", resolve);
  });
}
