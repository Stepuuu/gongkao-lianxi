import { questions as single } from './single.js';
import { questions as multi } from './multi.js';
import { questions as idiom } from './idiom.js';
import { questions as order } from './order.js';
import { questions as reading } from './reading.js';
import { questions as logic } from './logic.js';
import { questions as analogy } from './analogy.js';
import { questions as math } from './math.js';
import { questions as stats } from './stats.js';
import { questions as civics } from './civics.js';
import { essays as summary } from './summary.js';
import { essays as analysis } from './analysis.js';
import { essays as measures } from './measures.js';
import { essays as document } from './document.js';
import { essays as argument } from './argument.js';

export const extraQuestions = [
  ...single, ...multi, ...idiom, ...order, ...reading,
  ...logic, ...analogy, ...math, ...stats, ...civics
];

export const extraEssays = [...summary, ...analysis, ...measures, ...document, ...argument];
