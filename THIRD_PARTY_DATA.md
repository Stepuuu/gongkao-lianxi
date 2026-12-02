# 第三方题库与许可

## LogiQA 2.0 中文版

[开放许可题库](data/open-bank.js) 保留 LogiQA 2.0 中文训练集中的 1,791 条原始记录，其中 **1,787 道进入可作答题库**。数据集作者为 Hanmeng Liu、Jian Liu、Leyang Cui、Zhiyang Teng、Nan Duan、Ming Zhou、Yue Zhang。[作者发布的中文数据仓库](https://github.com/csitfun/LogiQA2.0_Chinese) · [数据集论文](https://doi.org/10.1109/TASLP.2023.3293046)

作者在中文数据仓库声明本作品采用 **Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International（CC BY-NC-SA 4.0）**。砚习整理的这一数据包沿用同一许可。分享或改编时，请注明原作者、原始数据和许可，说明改动，仅作非商业使用，并以相同许可分享改编版本。仓库根目录的 MIT 许可适用于项目原创软件；LogiQA 数据包的使用条件以此处单列的许可为准。[原始许可声明](https://github.com/csitfun/LogiQA2.0_Chinese/blob/6b85c9fc3e9de92c6f158e41b292337ef8a70ad9/README.md) · [许可摘要和法律文本](https://creativecommons.org/licenses/by-nc-sa/4.0/)

### 来源及本站改动

- 固定版本为 `6b85c9fc3e9de92c6f158e41b292337ef8a70ad9`，全部记录来自 `train_zh.txt`。原始文件 SHA-256 为 `d87a15811cda64cb021d43cb9bc1d282424a8dfb8e35e6a7f6d6a0b36b38a54e`。每道题都保留可回查的训练集 ID 和源文件行号。[原始训练文件](https://github.com/csitfun/LogiQA2.0_Chinese/blob/6b85c9fc3e9de92c6f158e41b292337ef8a70ad9/train_zh.txt)
- 作者说明，题目来自中国公务员考试及相关练习。原始记录包含材料、设问、四个选项、答案下标与样本 ID，没有逐题考区、招录年度、试卷题号或解析。本站将它们标作「开放许可题库」；题目中的历史年份仅是材料内容。
- 从训练集筛选具有完整可读文字、明确选项顺序和有效答案的记录。按规范化题干与选项去重，比较材料中的连续文字以过滤近似重复，并排除依赖缺失图表、材料不全或内容不适宜的记录。保留的选项维持原顺序，参考答案采用上游标注。另将能与 [LogiQA 第一版中文数据](https://github.com/lgw863/LogiQA-dataset/tree/ff6c4cbca47627b3ac2da94a29fa28204a167b41) 对应的 1,642 道题核对了答案文本，两版标注一致。抽查中发现另一道多空题的答案存在分歧，该题已剔除。
- 专项复核后，训练集 ID 4479、7458 因缺少题设，5985 因答案选项双重否定使意思相反，4844 因所标答案包含材料不支持的断言，均已退出可作答题库。
- 将材料与设问分段，清理原始题号和选项字母，统一部分标点与空白，排序题按句换行。本站另行归入行测专题，统一使用「进阶」作为站内难度标签，并附专题复盘提示。提示由本站编写，原作者未提供逐题解题过程。

题库覆盖判断推理和片段阅读，另含少量逻辑填空与语句排序题；各题的署名来源、上游 ID 与许可可在提交答案后查看。
