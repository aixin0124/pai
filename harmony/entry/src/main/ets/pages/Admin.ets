// 管理员管理页面示例 (ArkTS 改造：使用 network 封装)
import prompt from '@ohos.prompt';
import { get, post, del } from '../common/network';
import { kvSet } from '../common/distributedKVStore';

interface Admin { id?: number; username: string; password?: string }

@Component
struct AdminPage {
  @State list: Admin[] = [];
  @State username: string = '';
  @State password: string = '';

  aboutToAppear() {
    this.fetchList();
  }

  build() {
    Column({ space: 12 }) {
      Text('管理员管理').fontSize(22).fontWeight(FontWeight.Bold).margin({ top: 24 })
      TextInput({ placeholder: '用户名', text: this.username }).onChange(v => this.username = v)
      TextInput({ placeholder: '密码', text: this.password }).type(InputType.Password).onChange(v => this.password = v)
      Button('新增管理员').onClick(() => this.add())

      ForEach(this.list, (item: Admin) => {
        Row() {
          Text(item.username).width('50%')
          Button('删除').onClick(() => this.remove(item.id))
        }.width('100%').justifyContent(FlexAlign.SpaceBetween)
      })
    }.width('100%').padding(20)
  }

  async fetchList() {
    try {
      const data = await get('/admin/selectAll');
      this.list = data || [];
      // 同步到分布式 KV，便于另一设备监听 (真实场景可做节流)
      kvSet('adminList', JSON.stringify(this.list)).catch(()=>{});
    } catch (e) {
      prompt.showToast({ message: '加载失败' });
    }
  }

  async add() {
    if (!this.username || !this.password) { prompt.showToast({ message: '请输入用户名和密码' }); return; }
    try {
      await post('/admin/add', { username: this.username, password: this.password });
      this.username=''; this.password='';
      this.fetchList();
    } catch (e) {
      prompt.showToast({ message: '新增失败' });
    }
  }

  async remove(id?: number) {
    if (!id) return;
    try {
      await del(`/admin/delete/${id}`);
      this.fetchList();
    } catch (e) {
      prompt.showToast({ message: '删除失败' });
    }
  }
}

export default AdminPage;