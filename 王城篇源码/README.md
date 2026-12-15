# 蚀日残誓 · 王城篇

Windows 离线单文件游戏。直接运行上级目录中的「蚀日残誓·王城篇.html」。键位和路线见同目录的「王城篇玩法说明.txt」。实机截图目录保存浏览器直接截取的游戏画面。

## 构建和验证

使用 Node.js 与 npm。在本目录打开 PowerShell 后运行

~~~powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
~~~

构建会重新生成上级目录中的王城篇 HTML。贴图、音乐、游戏脚本与 Three.js 一并嵌入。仅开发和构建需要 Node.js。重新合成原声可运行 npm.cmd run score，再次构建即可更新游戏内音乐。

测试需要已安装的 Microsoft Edge。checks.mjs 运行战斗逻辑和随机输入测试。test.mjs 在带调试接口的 test.html 中使用可控时间步长，验证探索时的攻击、防御和翻滚，塔顶与全景的垂直视角，A/D 横移、鼠标转向、左右 Ctrl 环顾与松键回正、翻滚入场、跳过、复活、二阶段、登塔、篝火传送、古战场阵亡重试、化龙、半血后主动躲入盾阵与结局。登塔时逐秒比对平台中心和角色的位置，到站后实际转向并走上露台。随后另行打开正式 HTML，验证启动、三档分辨率、菜单、调试接口移除和离线运行。关闭页面后另开页面，从塔顶续行并再次进入千刃原。

首次执行 npm.cmd test 后，还可以完整播放二阶段过场并测试首帧跳过登场动画

~~~powershell
$env:WATCH_CG = '1'
node test.mjs
Remove-Item Env:WATCH_CG
~~~

## 源码

- main.js、ui.html、build.mjs 负责输入、主循环、界面与打包。
- journey.js、camera.js、lift.js 控制探索、过场分镜、复活、跟随视角、升降台运动及塔顶活动范围。
- city.js、districts.js、battlefield.js、grove.js、world.js、art.js、pbr.js 构建王城、植被、光照与材质。
- reaper.js 构建维萨恩的立体面具、兜帽、披风与长袍。armour.js、warrior.js 生成角色、冠冕和甲片，并根据动作与位移计算关节、落脚与披风摆动。
- combat.js 负责精力、攻击判定、格挡、弹反、破势、处决与阶段切换。
- effects.js、finish.js 处理特效和后期。music.mjs、sound.js 负责合成配乐和游戏音效。

## 第二章

- oath.js 编排第二章登场、化龙、龙焰、致谢与天光恢复，并负责战场和王城之间的切换。
- barrow.js 构建塔顶篝火、千刃原、战场遗物、亡魂盾阵和火焰。dragon.js 驱动龙的头颈、前后肢、龙翼和分节尾巴。
- combat.js 的 ancient 参数选择第二章规则。人形血条清空触发 shed，黑龙首次降至半血触发 breath 事件，先进入 charge 镜头，聚火完成后才播放亡魂列阵。inferno.js 定义固定的盾阵与安全边界。firelight.js 使用同一边界绘制火海和安全区。战斗恢复后实时检测玩家位置，每 0.28 秒结算一次灼烧。
- 本地存储键 eclipse-summit 记录是否到过塔顶。未启用存储时，本轮阵亡仍可从塔顶重试。
- 执行 npm.cmd test 后可用 node second.mjs 单独回归第二章。

## 篝火苏醒与赤日通道

从篝火启程时进入 wake。灰烬王倒下后进入 passage，rift.js 从当前倒地模型采样光点，再将光点导向天空中的落日。通道的位置固定在天穹塔外，跳过过场与塔顶续行都会保留通道。死亡时自动跳过开场。

构建测试页后运行 node story-check.mjs 可检查两段过场的关键镜头。运行 npm.cmd test 验证跳过流程。设置 WATCH_CG 为 1 后可测试完整播放和过场后的升降台操作。

## 过场字幕

人物台词只显示中文字幕。

## 声音与战斗

- 探索使用 requiem.mp3。灰烬王使用 crown.mp3，维萨恩两种形态使用 legion.mp3。sound.js 根据场景在约 0.8 秒内交叉淡入淡出，并用 Web Audio 分别合成鞋底接触、布料摩擦、破风、钢铁撞击和环境音。warrior.js 和 dragon.js 随步态相位触发脚步声，combat.js 发出攻击、弹反、受击和位移事件。
- 静止与正常移动分别每秒恢复 82 点和 12 点精力。弹反回满，轻斩削减 9 点僵直。移动喝药在 0.38 秒生效，0.77 秒结束。
- 灰烬王增加突刺与回旋横扫。维萨恩根据出招时机侧闪，绕侧后上挑或俯冲。两种形态在 2.8 秒内受到三次普通或重攻击后会后跃再突进。破势和阶段转换会清除待触发的反击。
- journey.js 和 oath.js 按动作和镜头时刻调用 sceneSound，跳过或切换场景时用 cutScene 淡出尚未结束的剧情声。音效总线增益为 0.85，独立于配乐。命中、格挡和弹反各自使用一个短音频缓冲区，单次接触只触发一个音源。挥空只有破风声，重击落空可触发地面碰撞声。脚步根据地面和角色调整音色。
- 王城篇源码中的 music 文件夹存放三首配乐，maps 存放贴图。剑命中使用约 0.14 秒的单次清脆高音，重斩的音高略低。
- 运行 node audition.mjs 可重新生成上级目录下的「预览/音效试听.wav」。前 8 秒依次为脚步、轻重斩、格挡和弹反，之后是篝火、升降台、化龙与盾阵。试听使用相同的音效代码，省略了配乐。
- motion.js 统一挥动、预警、落地和喝药的动画时间以及脚步相位。音效由动作时间触发，脚步按位移触发。sound.js 采用低延迟输出、短起音和无预读的软限幅。
- 运行 node build.mjs --test 后可用 node motion-check.mjs 在 Edge 中检查起步和操作首帧的音效调用，以及 30、60、120 帧模拟下的步态、头部横向位移、手脚交替摆动和举盾、喝药时的手部稳定性。node audio-check.mjs 离线渲染声音，检查起音、静音、峰值和两首战斗配乐。起音数据只反映合成信号，不包含操作系统和耳机延迟。node checks.mjs 验证精力、喝药、侧闪、绕侧以及场地中心和边缘的后跃反击。

## 素材与许可

Three.js 的 MIT 许可随正式 HTML 附带。配乐由 music.mjs 合成。角色、宫殿和王城使用代码构建。以下材质来自 Poly Haven，采用 [CC0](https://polyhaven.com/license)。

- [Medieval Blocks 03](https://polyhaven.com/a/medieval_blocks_03) 用于石墙，文件为 wall、wn。
- [Medieval Blocks 05](https://polyhaven.com/a/medieval_blocks_05) 用于地面，文件为 floor、fn、fr。
- [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) 用于金属，文件为 plate、pn、pr。
- [Castle Wall Slates](https://polyhaven.com/a/castle_wall_slates) 用于建筑，文件为 slate。
