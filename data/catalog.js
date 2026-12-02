import { questions as readingFocus } from './exam-reading-focus.js';
import { questions as mathFocus } from './exam-focus-math-v3.js';
import { questions as passages } from './exam-passages-v3.js';
import { questions as logicSets } from './exam-logic-sets-v3.js';
import { questions as pastV3 } from './exam-past-v3.js';
import { questions as pastVerbalV3 } from './exam-past-verbal-v3.js';
import { questions as quantV3 } from './exam-quant-v3.js';
import { questions as verbalV3 } from './exam-verbal-v3.js';
import { questions as reasonV3 } from './exam-reason-v3.js';
import { questions as figureV3 } from './exam-figure-v3.js';
import { questions as statsV3 } from './exam-stats-v3.js';
import { questions as knowledgeV3 } from './exam-knowledge-v3.js';
import { questions as politicsV3 } from './exam-politics-v3.js';
import { essays as caseEssays } from './exam-essays-v3.js';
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
  ...pastV3,
  ...pastVerbalV3,
  ...[readingFocus, mathFocus, passages, logicSets, quantV3, verbalV3, reasonV3, figureV3, statsV3, knowledgeV3, politicsV3].flat()
    .map((question) => ({ ...question, practiceLevel: 'exam' })),
];
export const essays = [...baseEssays, ...extraEssays, ...caseEssays];
