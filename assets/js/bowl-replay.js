// Values are the control step BEFORE each submitted command. The final row is the terminal state.
const bowlMoments = {
  0: ["pick xyz=[0.019, -0.064, 0.92] dz=0.09",
    "GPT 用 robot_view 看图，用 robot_point 取了三个点，再调用 pick。接下来的靠近和下探由程序连续执行。", "碗在桌上，底屉打开", "画面边缘能看到碗"],
  126: ["hold grip=1 count=5",
    "靠近用了 100 步，下探又走了 26 步，跟踪偏差过大，pick 停了。GPT 接手，让夹爪原地合拢 5 步。", "夹爪停在碗上方", "指尖靠近碗沿"],
  181: ["robot_point agentview [[99,170],[114,174]]",
    "合拢后程序又抬了 50 步，碗还在桌面。GPT 在固定相机画面上重新取点，张开夹爪再靠近。", "夹爪升起，碗仍在原处", "碗在画面里变小了"],
  319: ["move xyz=[0, 0.15, 1.08]",
    "第 259 步又合了 8 步，这次提起来了。第 319 步，GPT 发位置目标，程序带着碗往抽屉上方走。", "碗随夹爪升起", "碗沿在画面左侧，右边能看到酒瓶"],
  411: ["hold grip=-1 count=5",
    "第 403 步开始的微调只走了 8 步就因偏差中止。GPT 接下来发了 5 步张爪指令，负号代表张开。", "夹爪和碗都在底屉上方", "碗沿靠近指尖，右边是把手"],
  416: ["move xyz=[-0.06, 0.05, 1.15]",
    "张爪指令走完，GPT 给出撤离目标。程序从这里连续走到第 462 步，中间没有新的 GPT 指令。", "碗已落入抽屉", "指尖已松开碗沿"],
  462: ["robot_point agentview [[148,160]]",
    "手撤开了。GPT 在固定相机图上量把手的位置，再发一段闭爪移动指令。给靠近和推关留下了 58 步。", "碗留在底屉里，夹爪抬高", "左边是碗，中央是把手"],
  520: ["in = true   ·   close = false",
    "最后一段移动用完了 58 步。仿真器逐项检查，碗在底层抽屉里，抽屉仍然开着。整题失败。", "底屉仍然打开，碗在里面", "把手在指尖附近"]
};

const reader = document.querySelector("[data-bowl]");
if (reader) {
  const group = reader.querySelector(".bowl-jumps");
  const buttons = [...group.querySelectorAll("[data-bowl-step]")];
  const info = reader.querySelector(".bowl-info");
  const imgs = reader.querySelectorAll("img");
  function show(button) {
    const step = Number(button.dataset.bowlStep);
    const [command, note, scene, wrist] = bowlMoments[step];
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    imgs.forEach((img, i) => {
      img.alt = (i ? "腕部" : "固定") + "相机，第 " + step + " 步，" + (i ? wrist : scene);
      img.src = "assets/libero/steps/bowl-" + step + (i ? "-wrist.png" : "-scene.png");
    });
    info.querySelector("strong").textContent = "第 " + step + " 步";
    info.querySelector("span").textContent = "剩余 " + (520 - step) + " 步";
    info.querySelector("progress").value = step;
    info.querySelector("code").textContent = command;
    info.querySelector("p").textContent = note;
  }
  buttons.forEach(b => b.addEventListener("click", () => show(b)));
  group.hidden = false;
}
