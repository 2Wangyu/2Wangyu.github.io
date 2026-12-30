export const BLOG_POSTS = [
  {
    slug: "pick-mastery", date: "2026-12-30",
    title: "Pick Mastery 机械臂拼板的两条路线",
    category: "机器人", theme: "PPO 与 RUA · 18 篇", seriesName: "Pick Mastery",
    episodes: 18, action: "看两条路线 · 18 篇",
    cover: "assets/pick-v1/overview.jpg",
    summary: "PPO 在 P3 仿真复测中，10/10 板全部落稳，同批 2/10 板通过位姿和双相机严检。v1.1.0 算法适配层已完成，真机尚未部署。RUA 接入 Codex 选件，旧版小 E、小 S 各有一次真机入槽记录。新版暂无整板真机验收记录。",
    url: "pick-mastery.html",
    tags: ["PPO", "RUA", "Sim-to-Real", "MuJoCo", "灵巧手"],
    routes: [
      { slug: "pick-mastery-v1", url: "pick-mastery-v1.html", episodes: 10, title: "PPO Sim-to-Real 从零搭建机械臂拼装系统" },
      { slug: "pick-mastery-rua", url: "pick-mastery-rua.html", episodes: 8, title: "RUA 从看图选件到退手验收" },
    ],
    content: [{ heading: "Pick Mastery V1 · CR5 与 P3 右手 · Sim2Real", paragraphs: [
      "MuJoCo，M32 拼字板，蓝黄混色，身心智能。Gemini 2 和 D405 双相机、视觉定位、抓姿预检、中转换抓与路径规划。",
      "强化学习、直接补偿、两次纠偏、张指时长、PPO 训练、十板首次验收与逐件回放。",
      "P3 联动模型，原布局仿真复测。真机适配层的角度取整与控制时序。落稳与原严检，九通道映射、分段松手、给两个小 R 留位和腕部补偿。角度截断、指腹间距、2 ms 仿真步长、24 ms 状态存档和另一套 CR5 轨迹服务的 30 ms 周期。真机尚未部署。"
    ] }, { heading: "RUA 视觉装配 · 三相机与四视角", paragraphs: [
      "同一块 18 件拼板。工件编号、字形复核、反光与遮挡、双目与腕部 RGB-D、字牌、试提、抓取模板、邻件避让与持物纠偏。",
      "旧版小 E 和小 S 各有一次真机入槽记录。更换手型后另做几何检查。三轮现场预检 6.98–7.81 秒，不含抓取。",
      "蓝黄等高件的首阶段有 6 件候选，大 M、大 R 和身心智能。Codex 选件、复核，FastRUA 异步预选、退手验收、回执和重试计时。离线回放与模拟计时分开记录，暂无整板真机验收记录。",
    ] }],
  },

  {
    slug: "hand-sim2real", date: "2026-12-14",
    title: "从 URDF 到真机，我给灵巧手做标定",
    category: "机器人", theme: "灵巧手 · 3 篇连载", episodes: 3,
    action: "看 3 篇手记和标定曲线",
    cover: "assets/p2/follow.jpg",
    summary: "拇指屈曲都给 30°，换个侧摆位置，末节却多弯了 7.52°。我从几张手指照片讲起，把 P3 角度换算和 P2 左手跟随接起来。",
    url: "hand-sim2real.html",
    tags: ["URDF", "Sim2Real", "灵巧手", "P2", "P3"],
    content: [{ heading: "从关节轴到实拍", paragraphs: [
      "Real2Sim、Sim-to-Real、PPF 点云配准、多视角标定、重投影、关节角，指骨与外壳网格。",
      "P3 右手 MCP、IP、拇指屈曲 30°、12° 反算、PCHIP 曲线、MuJoCo。P2 左手 RGB 关键点、捏合、指尖间距、标记点、迁移包。"
    ] }],
  },
  {
    slug: "libero", date: "2026-12-13",
    title: "我让 GPT 操作仿真机械臂，从 130 道任务开始",
    category: "具身智能", theme: "LIBERO · 6 篇实验手记", episodes: 6,
    action: "读 6 篇手记与 40 段回放",
    cover: "assets/libero/steps/bowl-411-scene.png",
    summary: "Sol 首轮通过 106/130 项，剩下 24 项逐题补跑。另一次 40 题留出评测有 32 题官方通过，其中 21 题也过了过程审查。最后我把抓稳后的放置单独拿出来测。",
    url: "libero.html",
    searchTerms: [
      "LIBERO-90 LIBERO-10 LIBERO-Spatial LIBERO-Object LIBERO-Goal 重合任务 首次 最终 官方判定 过程审查 place 复测",
      "libero_spatial-0 libero_spatial-1 libero_spatial-2 libero_spatial-3 libero_spatial-4 libero_spatial-5 libero_spatial-6 libero_spatial-7 libero_spatial-8 libero_spatial-9",
      "libero_object-0 libero_object-1 libero_object-2 libero_object-3 libero_object-4 libero_object-5 libero_object-6 libero_object-7 libero_object-8 libero_object-9",
      "libero_goal-0 libero_goal-1 libero_goal-2 libero_goal-3 libero_goal-4 libero_goal-5 libero_goal-6 libero_goal-7 libero_goal-8 libero_goal-9",
      "libero_10-0 libero_10-1 libero_10-2 libero_10-3 libero_10-4 libero_10-5 libero_10-6 libero_10-7 libero_10-8 libero_10-9",
      "libero_90-16 libero_90-22 libero_90-23 libero_90-26 libero_90-27 libero_90-32 libero_90-40 libero_90-42 libero_90-43 libero_90-5 libero_90-72 libero_90-73 libero_90-75 libero_90-8 libero_90-81 libero_90-85 libero_90-89",
    ],
    tags: ["LIBERO", "GPT", "机器人", "抓放技能"],
    content: [{ heading: "四轮实验和两次工具对照", paragraphs: [
      "Sol 首测 106/130、补跑、微波炉、推盘子、字母汤罐、Astra 重试与复用、TurboVLA、365 回合。",
      "5090 正式留出 40 项、过程审查、约束审查、碰撞、双相机、黑碗、底屉、关抽屉、444 步、507 步、520 步、pick place skill、短动作原语、B/C 对照、放置技能、失败记录。"
    ] }],
  },
  {
    slug: "soda-real", date: "2026-12-03",
    title: "我让双臂机器人开一瓶汽水",
    category: "机器人", theme: "双臂真机 · 6 篇研发手记", episodes: 6,
    action: "看实拍与 6 篇手记",
    cover: "assets/soda/39.jpg",
    summary: "实拍第 53 秒，瓶盖掉了，镜头最后拍到左手递出瓶子。我又从 214 条调试记录里找到了完整的交接，也查到 27 次开盖检查通过后又失败的记录。",
    url: "soda-real.html",
    tags: ["双臂", "灵巧手", "开汽水", "真机"],
    content: [{ heading: "真机开瓶", paragraphs: [
      "Soda 双臂长程任务，瓶口坐标、抓瓶、点云配准、相机定位、瓶盖深度相差 15 厘米、挂钩、支点、力矩保护。",
      "退工具、关节限位、路径预检与调整共 24.51 秒、视觉验盖、交接、递瓶、放瓶、接瓶、P7、开瓶器。"
    ] }],
  },
  {
    slug: "soda-pi05", date: "2026-11-05",
    title: "π0.5 抓瓶实验，从 500 条双臂示范开始",
    category: "具身智能", theme: "π0.5 · 抓瓶实验", action: "查看 20 个验证场景",
    cover: "assets/soda/lift_bottle.png",
    summary: "我从 500 条仿真示范里截出抓瓶段，480 条用来训练。同一批 20 个验证场景里，15 个通过五指抓持和抬稳检查，其中 8 个也过了掌部这一关。",
    url: "soda-pi05.html",
    searchTerms: ["episode_0015 episode_0028 episode_0045 episode_0070 episode_0087 episode_0107 episode_0140 episode_0178 episode_0230 episode_0243 episode_0266 episode_0298 episode_0308 episode_0314 episode_0384 episode_0395 episode_0430 episode_0441 episode_0465 episode_0490"],
    tags: ["π0.5", "VLA", "Isaac Sim", "灵巧手"],
    content: [{ heading: "我用三路图像训练抓瓶策略", paragraphs: [
      "双臂开汽水，500 条示范，480 训练，20 验证集，图像和动作对齐 50 毫秒，Primary Strict 掌部接触。",
      "bimanual-soda-pi05、pi0.5、OpenPI 全参数微调、Joint42、TCP40、PhysX、0028、场景 75% 40%。"
    ] }],
  },
  {
    slug: "jaka", date: "2026-10-08",
    title: "我在河北师大搭的第一套机械臂抓取系统",
    category: "机器人", theme: "河北师范大学 · 现场实拍", action: "看现场与 5 节开发笔记",
    cover: "assets/jaka/lab.jpg",
    summary: "从一块苹果轮廓，算到 JAKA A5 和自研 P 手各自的目标。我沿着最后一条合手指令往回看，才分清求解器算出的预抓手型和调试版实际发出的固定手型。",
    url: "jaka.html",
    tags: ["JAKA", "灵巧手", "机器人", "手眼标定"],
    content: [{ heading: "河北师范大学教学项目", paragraphs: [
      "Gemini 2、YOLOE、手眼标定、RGB-D、掩膜深度中位数、TCP、点云、P 手、苹果和香蕉、真机联调、连续搬运、小智指令。"
    ] }],
  },
  {
    slug: "juejin-codex-claude-open-source", date: "2026-09-22",
    title: "Codex / Claude 使用笔记（1），从读代码到找回旧会话",
    category: "AI 编程", theme: "开发手记 · 工作流", action: "阅读站内手记",
    cover: "assets/images/code-study.svg",
    summary: "查合手等待的 6 秒，顺着调用处又找到了前面的 2 秒。切换后 Serena 消失、旧会话打不开，我也把工具注册和历史服务定义分开查了一次。",
    url: "codex-claude.html", sourceUrl: "https://juejin.cn/post/7687865854437474354",
    tags: ["Codex", "Claude", "AI 编程", "效率"],
    content: [{ heading: "AI 编程也要讲开源节流", paragraphs: [
      "Token 使用笔记、Serena MCP、CC Switch、CCSwitch、配置切换、会话归档、代码引用和交接。"
    ] }],
  },
];

// A route can be opened directly without becoming a second archive entry.
export const isArticlePage = url => Boolean(url?.endsWith(".html")) && BLOG_POSTS.some(
  post => post.url === url || post.routes?.some(route => route.url === url)
);

export function findPost(posts, slug) {
  return posts.find(post => post.slug === slug)
    ?? posts.flatMap(post => post.routes ?? []).find(route => route.slug === slug)
    ?? null;
}

// Keep each half of a bilingual series title together when a line can hold it.
export function setPostTitle(heading, post) {
  if (!post.seriesName || !post.title.startsWith(post.seriesName + " ")) {
    heading.textContent = post.title;
    return;
  }
  const parts = [post.seriesName, post.title.slice(post.seriesName.length + 1)];
  const spans = parts.map(text => {
    const part = document.createElement("span");
    part.style.display = "inline-block";
    part.style.maxWidth = "100%";
    part.textContent = text;
    return part;
  });
  heading.append(spans[0], " ", spans[1]);
}
