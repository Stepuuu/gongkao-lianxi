import { questions as baseQuestions } from './xingce.js';
import { essays as baseEssays } from './shenlun.js';

import { idiomLabQuestions } from './idiom-lab.js';
import { orderLabQuestions } from './order-lab.js';
import { extraQuestions, extraEssays } from './extension/index.js';

// Both the static app and the optional local review server use this catalog.
export const questions = [
  ...baseQuestions,
  ...idiomLabQuestions,
  ...orderLabQuestions,
  ...extraQuestions,
];
export const essays = [...baseEssays, ...extraEssays];
