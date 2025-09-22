// 历史推荐记录展示页面
import prompt from '@ohos.prompt';
import { getHistory, clearHistory, RecommendationRecord } from '../common/history';

@Component
struct HistoryPage {
  @State list: RecommendationRecord[] = [];
  @State loading: boolean = true;

  aboutToAppear() {
    this.refresh();
  }

  build() {
    Column({ space: 12 }) {
      Row() {
        Text('推荐历史').fontSize(22).fontWeight(FontWeight.Bold)
        Blank()
        Button('清空').onClick(()=> this.doClear())
      }.width('100%').alignItems(VerticalAlign.Center)

      if (this.loading) {
        Text('加载中...');
      } else if (this.list.length === 0) {
        Text('暂无记录');
      } else {
        List() {
          ForEach(this.list, (item: RecommendationRecord) => {
            ListItem() {
              Column({ space:4 }) {
                Text(new Date(item.time).toLocaleString()).fontSize(12).fontColor('#888')
                Text(`心率:${item.heartRate} 呼吸:${item.respiratoryRate} 来源:${item.source}`)
                  .fontSize(14)
                Text(item.list.join('、')).fontSize(16).fontColor('#FFD666')
              }.padding(8)
            }
          })
        }
      }
    }.width('100%').padding(16)
  }

  async refresh() {
    this.loading = true;
    this.list = await getHistory();
    this.loading = false;
  }

  async doClear() {
    await clearHistory();
    prompt.showToast({ message: '已清空' });
    this.refresh();
  }
}

export default HistoryPage;