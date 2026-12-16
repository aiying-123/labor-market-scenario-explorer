# 2026–2036 劳动力市场与经济情景探索器
**Labor Market Scenario Explorer** · Interactive, local-first scenario explorer for AI diffusion and the U.S. economy.

调整 AI 能力、采用、任务效率、自动化、新任务补回和再就业时间，对照美国 GDP、失业与收入分配在不同条件下的变化。**这是情景教学与敏感性工具，不是预测。** 页面不需要账号、API 密钥或网络；只有点击参考资料才会离开本地。

## 运行与复现

1. 下载仓库，双击 `index.html`。页面主功能不依赖服务器。
2. 选「显著变化」和 2030：GDP 相对无 AI 路径 **+8.3%**、总失业率 **4.6%**、劳动收入份额 **56.1%**。
3. 调整任一参数，再导出情景 JSON。文件保留一组输入、模型版本、选中年份与两年结果，不包含个人资料。
4. 可用 Node.js 18+ 检查模型，无需安装依赖：`node --test tests/model.test.cjs`。在 Node.js 可通过 `require('./model.js').calculate(JSON.parse(raw).inputs)` 复算导出数据（`raw` 为 JSON 文件正文）。

## 哪些是来源，哪些是本工具的假设？

- **2030 基准输出**：七个宏观指标的三组数值对齐 [Korinek 等，《Economic Scenarios for Transformative AI》，表 3](https://assets.claude.com/cf58f84d46a4a76bf5a5b039ac695fba6b80041c.pdf)。它们是论文里的条件化输出，不是现实数据。工具的滑杆是便于操作的近似表达，不能当作论文参数的完整复刻。
- **自定义 2030**：用两个加权指数做分段插值；权重由本工具设定，不是论文估计的因果系数。超过锚点范围时，指数会钳制，部分输出可能不再变化。
- **2031–2036**：本工具从 2030 输出作启发式延伸；动量设为零不等于所有指标恒定。曲线中间点是示意插值，不是逐年模拟或观测。
- **单位**：GDP 和工资是相对无 AI 路径的百分比；失业率和劳动份额是各自的水平；路径图里的失业与劳动份额差是百分点。
- **未覆盖**：经济周期、宏观政策、金融反馈、地区差异和个体职业决策。ILO 和 IMF 链接仅供背景阅读，不是本工具的数值校准来源。

## 文件

- `index.html`：交互与图形。
- `model.js`：可独立调用的计算，不依赖 DOM。
- `tests/model.test.cjs`：校准值、预设边界连续性、动量隔离、确定性及输入检查。

首版参考 [Anthropic 情景探索器](https://www.anthropic.com/institute/econ-scenarios)；此项目并非 Anthropic 官方实现。包内不分发论文、第三方图片或原始数据库。
