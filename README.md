# Agent Hub

[**试试横屏桌宠 →**](https://joeyz8096.github.io/orbit-open/)　[五种模式](https://joeyz8096.github.io/orbit-open/#gallery)　[创作工作台](https://joeyz8096.github.io/orbit-open/#studio)　[背屏规格](https://joeyz8096.github.io/orbit-open/#design)　[开发者](https://joeyz8096.github.io/orbit-open/#dev)

[![Agent Hub 家庭底座概念设计](assets/cover.jpg)](https://joeyz8096.github.io/orbit-open/)

一块屏，三种用法。桌上看 Codex 和 Claude 的任务，出门当手机背屏，回家放到 HomePod mini 上方。

[**看看三种形态 →**](https://joeyz8096.github.io/orbit-open/#docks)　切换家里、桌边和出门三种场景。点「取下屏幕」，看看独立支架怎么托住屏幕。

[**磁吸与充电 →**](https://joeyz8096.github.io/orbit-open/#charging)　小米 6 原型使用 USB-C。家庭底座是独立概念设计，无需改造音箱。MagSafe 和 Qi2 兼容性尚未验证。

[**换一幅风景 →**](https://joeyz8096.github.io/orbit-open/#wallpapers)　在蓝夜、湖畔和墨燕之间切换，点击时钟下的任务，体验从测试到确认的过程。

[**在手机上派任务 →**](https://joeyz8096.github.io/orbit-open/#phone-demo)　小米 6 可通过 USB 连接 Mac 查看进度，测试版已有派任务入口。蓝牙同步仍在测试。网页只使用示例数据。

[五种模式](https://joeyz8096.github.io/orbit-open/#gallery) 都能在网页上试用。陪伴模式会提醒你下一场会议，工作模式让你模拟确认任务，控制模式可以翻页，记忆模式能给录音打标记，创造模式则展示 ESP32 旋钮调光。演示使用示例数据。

往下滑，拖动银色手机看看背屏怎么贴合。切到「单机」或「拆解」，还能看清背屏的结构。

网页演示无需登录。磁吸背屏为概念设计，贴合、磁吸与供电尚待实机验证。

## 试试做一个专注钟

1. 打开[工作台](https://joeyz8096.github.io/orbit-open/#studio)，输入「专注 25 分钟」，点「预览」。
2. 按橙色侧键，开始或暂停计时。
3. 在「设计」里换个颜色，或设置你习惯的按键。

网页通过本地模板生成预览，使用模拟的任务、文件和传感器读数。应用保存在当前浏览器，分享首页不会附带草稿。要交流自己的应用，可以导出 `.orbit` 文件，在另一台设备上导入并检查权限。

## 桌宠和配件

[**打开 Agent Hub 桌面伙伴 →**](https://joeyz8096.github.io/orbit-open/companion/)　[换背板与旋钮](https://joeyz8096.github.io/orbit-open/companion/#modules)　[宣传海报](https://joeyz8096.github.io/orbit-open/companion/#gallery)　[3D 模型与试装包](https://joeyz8096.github.io/orbit-open/companion/#resources)

[![桌宠、任务副屏与墨水屏](companion/media/cover.jpg)](https://joeyz8096.github.io/orbit-open/companion/)

点「试试提醒」，再点桌宠的眼睛和屏幕上的任务，体验一次示例对话。顶部橙色按键可切换显示模式。背面的无线电源、旋钮和穿带板是设计原型，装配与供电仍待硬件验证。

[模型与打印包校验文件](companion/files/SHA256SUMS.txt)

## 开发资料

| 下载 | 内容 |
|---|---|
| [SDK](https://joeyz8096.github.io/orbit-open/downloads/ORBIT-SDK.zip) | 19 个应用、规则格式、命令行、Android 示例及语音配件适配示例 |
| [ESP32-S3 固件](https://joeyz8096.github.io/orbit-open/downloads/ORBIT-Firmware.zip) | 五套 XIAO ESP32-S3 配置、源代码和接线说明 |
| [外观模型和纸样](https://joeyz8096.github.io/orbit-open/downloads/ORBIT-Design.zip) | GLB、USDZ、STEP、占位模型及 1∶1 打印稿 |

[校验文件](downloads/SHA256SUMS.txt)　·　[Three.js 许可](assets/THREE-LICENSE)

**机型说明**　网页中的银色手机以 iPhone 18 Pro Max 为外观参考，镜头、按键与贴合位置为近似设计。下载的模型和纸样对应 iPhone Air 版，不能用来判断其他机型是否适配。

下载包用于开发验证。上板前请先核对板型、引脚和供电。小屏、磁吸、整机装配和无电池运行仍需实机验证。网页不包含 Android 主程序、Mac 配对程序或在线模型服务。

## 在本地查看

在仓库根目录运行 `python3 -m http.server 8080 --bind 127.0.0.1`，打开本机 8080 端口。仓库内容可直接作为静态网站托管，无需构建或填写密钥。

