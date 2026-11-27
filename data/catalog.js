import { questions as baseQuestions } from './xingce.js';
import { essays as baseEssays } from './shenlun.js';

import { idiomLabQuestions } from './idiom-lab.js';
import { orderLabQuestions } from './order-lab.js';

// Both the static app and the optional local review server use this catalog.
export const questions = [...baseQuestions, ...idiomLabQuestions, ...orderLabQuestions];
export const essays = [...baseEssays];
