import { knowledgePrimaryPlus } from './knowledge-primary-plus.js';
import { statsOfficialPlus } from './stats-official-plus.js';
import { statsRealSecond } from './stats-real-second.js';
import { statsRealPlus } from './stats-real-plus.js';
import { politicsPrimaryPlus } from './politics-primary-plus.js';
import { quantReal2022 } from './quant-real-2022.js';
import { quantMethodsPlus } from './quant-methods-plus.js';
import { quantRealPlus } from './quant-real-plus.js';
import { knowledgeRealPlus } from './knowledge-real-plus.js';
import { politicsRealPlus } from './politics-real-plus.js';
import { openBankQuestions } from './open-bank.js';
import { directPastQuestions } from './direct-past.js';
import { jiangsuMath } from './jiangsu-math.js';
import { diagramQuestions } from './figure-puzzles.js';
import { topicQuestions } from './topics.js';
import { pastQuestions } from './past-papers.js';
import { reconstructedQuestions, grainQuestions } from './exam-material.js';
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
  ...diagramQuestions,
  ...topicQuestions,
  ...pastQuestions,
  ...reconstructedQuestions,
  ...grainQuestions,
  ...jiangsuMath,
  ...directPastQuestions,
  ...openBankQuestions,
  ...statsRealPlus,
  ...statsOfficialPlus,
  ...statsRealSecond,
  ...politicsPrimaryPlus,
  ...quantMethodsPlus,
  ...quantRealPlus,
  ...quantReal2022,
  ...knowledgeRealPlus,
  ...knowledgePrimaryPlus,
  ...politicsRealPlus,
];
export const essays = [...baseEssays, ...extraEssays];
