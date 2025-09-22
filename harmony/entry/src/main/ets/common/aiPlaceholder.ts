// AI 能力占位：未来可引入本地轻量模型或调用云端推理
export async function localRecommend(heartRate: number, respiratoryRate: number): Promise<string[]> {
  // TODO: 替换为真正的 AI Engine / ML Kit 推理调用
  if (heartRate > 90) return ['放松呼吸训练', '轻音乐冥想'];
  if (heartRate < 55) return ['慢走热身', '拉伸运动'];
  return ['适度散步', '补水休息'];
}
