import { loadDataset, loadSchemas } from './loadData.ts';
import { validateData } from './validateData.ts';

const data = loadDataset();
const { errors, warnings } = validateData(data, loadSchemas());

for (const w of warnings) console.warn(`  upozornění  ${w}`);
for (const e of errors) console.error(`  CHYBA       ${e}`);

if (errors.length > 0) {
  console.error(`\nData neprošla: ${errors.length} chyb.`);
  process.exit(1);
}
console.log(
  `Data jsou v pořádku: ${data.places.length} míst, ${data.holders.length} držitelů, ` +
    `${data.events.length} událostí, ${data.sources.length} zdrojů.`,
);
