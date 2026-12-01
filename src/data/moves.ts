// 動作庫（規格 5-2）。示範用「靜態圖 + 一句文字指令」，不用影片。
// demoImage 先用佔位圖；有圖之後放在 public/images/moves/<id>.png 並填入路徑即可。

export type Level = 1 | 2 | 3;

export type Move = {
  id: string;
  level: Level;
  name: string;
  /** 給分標準（判斷方看這個） */
  rule: string;
  /** 一句文字指令（做動作方看這個） */
  demoText: string;
  /** 靜態示範圖；null = 還沒有圖，顯示佔位圖 */
  demoImage: string | null;
  /** 「再試一次」時給做動作方的提示 */
  tips: string[];
  /** 計時類動作：撐 10 秒算一下 */
  timed?: boolean;
};

export const LEVEL_NAME: Record<Level, string> = { 1: "坐姿", 2: "扶椅站姿", 3: "平衡" };

export const MOVES: Move[] = [
  { id: "seated_march", level: 1, name: "坐姿抬腿踏步", rule: "大腿抬離椅面，左右交替各算一下", demoImage: null,
    demoText: "坐穩在椅子上，雙手扶膝，左右腳輪流抬起，大腿離開椅面。",
    tips: ["大腿再抬高一點，要離開椅面。", "背挺直，不要往後靠。"] },
  { id: "seated_knee_ext", level: 1, name: "坐姿伸膝", rule: "小腿伸直到與地面平行", demoImage: null,
    demoText: "坐穩，慢慢把一隻腳向前伸直，停一下再放下，換另一隻腳。",
    tips: ["腳再伸直一點，要和地面平行。", "慢慢來，不用急。"] },
  { id: "arms_up", level: 1, name: "雙手舉高", rule: "雙手舉過頭頂，手肘伸直", demoImage: null,
    demoText: "坐直，雙手一起向上舉過頭頂，手肘伸直，再慢慢放下。",
    tips: ["手再舉高一點，要舉過頭頂。", "手肘伸直，不要彎。"] },
  { id: "chest_open", level: 1, name: "擴胸運動", rule: "手肘向後打開，胸口挺起", demoImage: null,
    demoText: "雙手握拳放在胸前，手肘用力向後打開，胸口挺起來。",
    tips: ["手肘再往後一點。", "胸口挺起，肩膀放鬆。"] },
  { id: "seated_twist", level: 1, name: "坐姿轉身", rule: "上半身轉向側邊，肩膀轉過去", demoImage: null,
    demoText: "坐穩，雙手抱胸，上半身慢慢轉向一邊，再轉向另一邊。",
    tips: ["肩膀再轉過去一點。", "屁股和腳不要動。"] },
  { id: "hand_grip", level: 1, name: "握拳張手", rule: "手指完全張開再握緊", demoImage: null,
    demoText: "雙手伸到身前，手指用力張開，再用力握緊。",
    tips: ["手指要完全張開。", "握拳時用力握緊。"] },
  { id: "sit_to_stand", level: 2, name: "扶椅坐站", rule: "從坐到完全站直再坐下", demoImage: null,
    demoText: "雙手扶著椅子，慢慢站起來站直，再慢慢坐下。",
    tips: ["要站到完全站直。", "坐下時慢慢來，不要跌坐。"] },
  { id: "heel_raise", level: 2, name: "扶椅墊腳尖", rule: "腳跟離地，停 2 秒", demoImage: null,
    demoText: "站在椅子後面，雙手扶椅背，腳跟抬起來，停 2 秒再放下。",
    tips: ["腳跟再抬高一點。", "要停住 2 秒再放下。"] },
  { id: "side_leg_raise", level: 2, name: "扶椅側抬腿", rule: "腳向側邊抬起，身體不傾斜", demoImage: null,
    demoText: "扶著椅背站好，一隻腳向側邊抬起，身體保持直立。",
    tips: ["腳再向側邊抬高一點。", "身體不要歪向一邊。"] },
  { id: "hamstring_curl", level: 2, name: "扶椅後勾腿", rule: "小腿向後勾，膝蓋朝下", demoImage: null,
    demoText: "扶著椅背站好，一隻腳的小腿向後勾起，膝蓋朝下。",
    tips: ["小腿再往後勾高一點。", "膝蓋朝下，不要往前頂。"] },
  { id: "single_leg_stand", level: 3, name: "扶椅單腳站", rule: "單腳站立撐 10 秒算一下", demoImage: null, timed: true,
    demoText: "一手扶著椅背，抬起一隻腳，站穩撐 10 秒。",
    tips: ["再站穩一點，要撐滿 10 秒。", "眼睛看前面，會比較穩。"] },
  { id: "march_in_place", level: 3, name: "原地踏步", rule: "膝蓋抬到大約腰的一半高", demoImage: null,
    demoText: "站好，左右腳輪流抬起，膝蓋抬到大約腰的一半高。",
    tips: ["膝蓋再抬高一點。", "身體保持直立。"] },
  { id: "weight_shift", level: 3, name: "重心左右移", rule: "身體左右移動，腳不離地", demoImage: null,
    demoText: "雙腳站開，身體慢慢移到左腳，再移到右腳，腳不離地。",
    tips: ["身體再多移一點。", "腳要踩在地上，不要抬起來。"] },
  { id: "tandem_stand", level: 3, name: "前後腳站立", rule: "腳跟對腳尖站 10 秒算一下", demoImage: null, timed: true,
    demoText: "一腳放在另一腳正前方，腳跟對腳尖，站穩 10 秒，需要時扶椅背。",
    tips: ["腳跟要對著另一腳的腳尖。", "站不穩就扶一下椅背。"] },
];

export const getMove = (id: string) => MOVES.find((m) => m.id === id);
