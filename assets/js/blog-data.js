export const BLOG_POSTS = [
  {
    slug: "pick-mastery-v1", date: "2026-12-30",
    title: "PPO Sim-to-Real 从零搭建机械臂拼装系统",
    category: "机器人", theme: "Pick Mastery · 9 篇连载", seriesName: "PPO Sim-to-Real",
    cover: "assets/pick-v1/overview.jpg",
    summary: "从仿真里抓住第一个 M，到 CR5 带着 P3 右手拼完 18 件。我把双相机定位、PPO 纠偏和十板复测分篇记下来。真机适配已完成，部署后续更新。",
    url: "pick-mastery-v1.html",
    tags: ["PPO", "Sim-to-Real", "MuJoCo", "灵巧手"],
    content: [{ heading: "Pick Mastery V1 · CR5 与 P3 右手 · Sim2Real", paragraphs: [
      "M32 拼字板，蓝黄混色，身心智能。Gemini 2 和 D405 双相机、视觉定位、抓姿预检、中转换抓与路径规划。",
      "强化学习、直接补偿、两次纠偏、张指时长、PPO 训练、十板首次验收与逐件回放。",
      "真机适配、九通道映射、P3 联动模型、分段松手与小 R 顺序。实机部署待更新。"
    ] }],
  },
  {
    slug: "hand-sim2real", date: "2026-12-14",
    title: "从 URDF 到真机，我给灵巧手做了一次标定",
    category: "机器人", theme: "灵巧手 · Sim2Real",
    cover: "assets/p2/follow.jpg",
    summary: "拇指屈曲读数同样是 30°，侧摆一换，末节就多弯了约 7.52°。我把两种换算法放在一张图上，再回看 P2 左手的跟随实拍。",
    url: "hand-sim2real.html",
    tags: ["URDF", "Sim2Real", "灵巧手", "MuJoCo", "P2"],
    content: [{heading:"灵巧手仿真与真机映射", paragraphs: ["同样是 30°，拇指为什么弯得不一样？MCP、IP、P3 右手、P2 左手、捏合、RGB、指尖间距、关节反算、标定和迁移。", "Real2Sim、PCHIP 插值、欠驱动关节联动、PPF 点云配准与指令反算。"]}],
  },
  {
    slug: "libero",
    date: "2026-12-13",
    title: "用 GPT 操作仿真机械臂，130 个任务能完成多少？",
    category: "具身智能",
    theme: "LIBERO · 实验复盘",
    cover: "assets/images/arm-study.svg",
    summary: "Sol 首轮通过 106 项。黑碗已经放进抽屉，怎么还是没过？用双相机对照 520 步里的指令，再查两次放置到底是谁收的尾。",
    url: "libero.html",
    tags: ["LIBERO", "GPT", "机器人"],
    content: [{ heading: "四轮实验", paragraphs: ["仿真机械臂 黑碗 底屉 关抽屉 双相机 520 步 pick place skill TurboVLA 字母汤罐 约束审查 失败记录 5090。", "Sol、Astra、5090 对照，黑碗、推盘子、汤罐与 pick / place 技能复测。"] }],
  },
  {
    slug: "soda-real", date: "2026-12-03",
    title: "双臂开汽水，瓶盖掉了就算成功吗？",
    category: "机器人", theme: "真机实拍 · 六篇研发手记",
    cover: "assets/soda/39.jpg",
    summary: "实拍第 53 秒，瓶盖掉了。翻完 214 条调试记录，才发现开盖后的 27 次失败，有 14 次停在放瓶到桌面这一步。",
    url: "soda-real.html",
    tags: ["双臂", "灵巧手", "开汽水", "真机"],
    content: [{heading:"真机开瓶",paragraphs: ["抓瓶 瓶盖 定位 点云 15 厘米 深度 撬动 挂钩 支点 规划耗时 退工具 交接 递瓶 放瓶 接瓶 P7 214 条调试记录。", "Soda 双臂灵巧手长程任务，抓瓶、深度定位、挂钩撬盖、退出工具、规划耗时、视觉验盖和交接。"]}],
  },
  {
    slug: "soda-pi05", date: "2026-11-05",
    title: "π0.5 抓瓶实验，从 500 条双臂示范开始",
    category: "具身智能", theme: "π0.5 · 双臂操作",
    cover: "assets/soda/pry.png",
    summary: "同一批验证场景，按五指抓稳算过了 15 个，加上掌部接触只剩 8 个。从图像和动作怎么配对，讲到 7 次判定分歧。",
    url: "soda-pi05.html",
    tags: ["π0.5", "VLA", "Isaac Sim", "灵巧手"],
    content: [{heading:"双臂抓瓶实验", paragraphs: ["让双臂机器人开汽水，π0.5 学到了哪一步？抓瓶 500 条示范 480 训练 20 验证集 Primary Strict 掌部接触 0028 时序。", "bimanual-soda-pi05，OpenPI 全参数微调，Joint42 与 TCP40，PhysX 抓瓶评分。"]}],
  },
  {
    slug: "jaka", date: "2026-10-08",
    title: "我的第一个机器人项目，从相机标定到灵巧手抓取",
    category: "机器人", theme: "真机教学 · 现场实拍",
    cover: "assets/jaka/lab.jpg",
    summary: "在河北师范大学，我把相机、JAKA A5 和公司自研的 P 手接到一起。让机械臂拿起一颗苹果，为什么要在合手后多等 6 秒？",
    url: "jaka.html",
    tags: ["JAKA", "灵巧手", "机器人", "手眼标定"],
    content: [{heading:"河北师范大学教学项目",paragraphs: ["看见了，为什么还抓不准？河北师范大学机械臂教学项目 河北师大 视觉抓取 手眼标定 自研 P 手 TCP 深度 点云 坐标变换 苹果 连续搬运。", "Gemini 2、YOLOE、P 手与小智指令。"]}],
  },
  {
    slug: "juejin-codex-claude-open-source",
    date: "2026-09-22",
    title: "Codex / Claude 使用笔记（1）：AI 编程也要讲开源节流",
    category: "AI 编程",
    theme: "掘金 · 外部文章",
    cover: "assets/images/code-study.svg",
    summary: "我如何管理 Codex 和 Claude 的 Token 消耗，配置 Serena、整理会话归档，并在不同服务之间切换。",
    url: "https://juejin.cn/post/7687865854437474354",
    tags: ["Codex", "Claude", "AI 编程", "效率"],
    content: [
      {
        heading: "在掘金阅读完整文章",
        paragraphs: [
          "这是一篇外部文章索引。点击卡片即可打开掘金原文，查看完整内容。",
        ],
      },
    ],
  },
];

export const isArticlePage = url => BLOG_POSTS.some(post => post.url === url && url?.endsWith(".html"));

export function findPost(posts, slug) {
  return posts.find((post) => post.slug === slug) ?? null;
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
