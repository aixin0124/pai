// 健康数据 + 推荐示例 (ArkTS 改造：订阅 + AI 兜底)
import prompt from '@ohos.prompt';
import { post } from '../common/network';
import { subscribeHealth, unsubscribeHealth, HealthSample } from '../common/health';
import { preferRecommend } from '../common/aiEngine';
import { HeartChart } from '../components/HeartChart';
import { pushHistory } from '../common/history';
import { FEATURE_FLAGS } from '../common/config';

interface HealthData { heartRate: number; respiratoryRate: number }

@Component
struct HealthPage {
  @State heartRate: number = 72;
  @State respiratoryRate: number = 18;
  @State recommendations: string[] = [];
  @State source: 'server' | 'local' | '' = '';
  @State chartRef: HeartChart | undefined;
  @State lastRecommendTime: number = 0;
  @State loading: boolean = false;
  private listener: (s: HealthSample) => void = (s: HealthSample) => {
    this.heartRate = s.heartRate;
    this.respiratoryRate = s.respiratoryRate;
    // 推入心率图
    this.chartRef?.addPoint(this.heartRate);
  }

  aboutToAppear() {
    subscribeHealth(this.listener);
  }

  aboutToDisappear() {
    unsubscribeHealth(this.listener);
  }

  build() {
    Column({ space: 14 }) {
      Text('健康监测与推荐').fontSize(22).fontWeight(FontWeight.Bold).margin({ top: 24 })
      // 心率曲线
      HeartChart({ maxPoints: 40 })
        .ref(el => this.chartRef = el)
      Row() {
        Text(`心率: ${this.heartRate} bpm`).fontSize(16)
        Blank()
        Text(`呼吸: ${this.respiratoryRate} 次/分`).fontSize(16)
      }.width('100%')
      Row() {
        Text(`数据模式: ${FEATURE_FLAGS.mockMode ? 'Mock' : 'Real'}`).fontSize(12).fontColor('#888')
        if (this.source) { Text(`  来源: ${this.source}` ).fontSize(12).fontColor('#888') }
      }
      Button(this.loading ? '获取中...' : '获取推荐活动')
        .onClick(() => this.fetchRecommendations())
        .backgroundColor('#0052D9')
        .height(44).width('100%').borderRadius(8)
      if (this.recommendations.length > 0) {
        Column({ space:6 }) {
          Text('推荐活动:').fontWeight(FontWeight.Medium).margin({ top: 8 })
          ForEach(this.recommendations, (item: string) => {
            Text(item).fontSize(16).margin({ top: 2 })
          })
          Text(`最近更新时间: ${this.lastRecommendTime ? new Date(this.lastRecommendTime).toLocaleTimeString() : '-'}`)
            .fontSize(12).fontColor('#999').margin({ top:4 })
        }.width('100%').padding({ top:8 })
      }
    }.width('100%').padding(20).justifyContent(FlexAlign.Start)
  }

  async fetchRecommendations() {
    this.loading = true;
    const payload: HealthData = { heartRate: this.heartRate, respiratoryRate: this.respiratoryRate };
    try {
      // 先尝试服务器推荐
      const serverData = await post('/api/recommendations', payload, { auth: false }).catch(() => null);
      if (serverData && serverData.recommendations) {
        this.recommendations = serverData.recommendations;
        this.source = 'server';
      } else {
        // 本地 AI（优先模型 -> 规则）兜底
        const res = await preferRecommend({ heartRate: payload.heartRate, respiratoryRate: payload.respiratoryRate });
        this.recommendations = res.list;
        this.source = 'local';
      }
      this.lastRecommendTime = Date.now();
      // 写入历史
      await pushHistory({
        id: `${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
        time: this.lastRecommendTime,
        heartRate: this.heartRate,
        respiratoryRate: this.respiratoryRate,
        list: this.recommendations,
        source: this.source || 'local'
      });
    } catch (e) {
      prompt.showToast({ message: '获取失败' });
    } finally {
      this.loading = false;
    }
  }
}

export default HealthPage;