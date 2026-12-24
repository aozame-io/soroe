# 3D 模型查看器 {#3d-model-viewer}

`@soroe/model` 以 Soroe UI 的外观显示 3D 模型：可以用手、键盘或按钮旋转、移动模型，并从近处观看。它是独立的包，不使用 3D 的应用不会带上它。

> `@soroe/model` 还没有发布到 npm。登记名称后的第一个版本会包含它；在那之前，它位于仓库的 `packages/model`。

```sh
bun add @soroe/model @soroe/ui three
```

```tsx file=src/Chair.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Chair() {
  return <ModelViewer src="/models/chair.glb" label="A wooden chair" />;
}
```

模型由 [three.js](https://threejs.org/)（`three`，MIT）读取和绘制。它不在 `@soroe/model` 里面：请一并安装，并在需要时自行更新。它不随应用加载，而是在第一个模型出现时才加载，压缩后的脚本约 170 kB。

查看器高 480 像素，可以用 `className` 指定其他高度。[目录](https://aozame-io.github.io/soroe/demo/ui/)里有会转动的风车、用于打印的零件和点云。

## 格式 {#formats}

| 格式           | 显示的内容                                             |
| -------------- | ------------------------------------------------------ |
| `.glb` `.gltf` | glTF 2.0 的材质、纹理和动画。最适合网页                |
| `.vrm`         | 虚拟形象的人物：VRM 1.0 和 0.x。见[虚拟形象](#avatars) |
| `.stl`         | 灰色的形状                                             |
| `.obj`         | 灰色的形状。颜色在另一个文件（`.mtl`）中，不会读取     |
| `.ply`         | 形状或点云，带有各点的颜色                             |
| `.3mf`         | 形状和颜色                                             |

格式根据文件内容判断，而不是根据名称。`src` 是地址或文件的字节：`Blob`（例如用户选择的 `File`）、`ArrayBuffer` 或 `Uint8Array`。文件不变时请保持同一个对象：新的对象会重新打开文件。只有地址相同的 `URL` 和指向同一块内存的 `Uint8Array` 可以重新创建。

STL 和 3MF 以 z 为上，其他格式以 y 为上，与写出这些格式的软件一致。如果模型是横躺着的，请传入 `up`。

## 用手和键盘操作 {#with-a-hand-with-the-keyboard}

| 操作         | 手                      | 按键           | 按钮           |
| ------------ | ----------------------- | -------------- | -------------- |
| 旋转         | 拖动，或用一根手指      | 方向键         | 向左转、向右转 |
| 靠近、远离   | 滚轮、捏合、两根手指    | `+` 和 `-`     | 放大、缩小     |
| 移动         | 按住 Shift 或用右键拖动 | Shift 加方向键 |                |
| 看向某个位置 | 在该位置按两次          |                |                |
| 转到某一侧   |                         | Home 回到最初  | 视角列表       |

页面滚动经过模型时，与经过图片一样：在按一次模型或用 Tab 到达它之前，滚轮和上下移动的手指都用于滚动页面。

文件中的动画由按钮开始和停止。只有 VRM 中的人物会自己动，按下暂停按钮即可停止。如果用户在设备上要求减少动态效果，人物在按下播放按钮之前保持静止，转到其他视角时也不会有滑动效果。

## 为看不到图像的人 {#for-those-who-do-not-see-the-picture}

模型的图像对读屏软件没有意义，所以要靠 `label`：请写明模型是什么，而不是写“3D 模型”。每次旋转后，查看器会说出现在从哪里看（“右前方，从上方看”）。工具栏最后一个按钮显示的详细信息是文字：格式、尺寸，以及三角形和点的数量。

如果形状本身很重要，例如在商店里，请在页面中也用文字描述。

## 虚拟形象 {#avatars}

VRM 是用于人物的 glTF：直播、游戏和会议中的角色。这样的文件可以直接打开，但人物只是张开双臂站着。要让人物动起来，请安装 [`@pixiv/three-vrm`](https://github.com/pixiv/three-vrm)（MIT），并通过 `vrm` 传入：

```sh
bun add @pixiv/three-vrm
```

```tsx file=src/Avatar.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Avatar() {
  return (
    <ModelViewer
      src="/models/mina.vrm"
      label="Mina, a girl with purple hair"
      vrm={() => import('@pixiv/three-vrm')}
    />
  );
}
```

- 人物放下手臂、呼吸、眨眼，头发和衣服会摆动。暂停按钮会停止所有这些动作；查看器滚动到看不见的位置时也会自动停止
- 工具栏中的表情列表显示文件中的表情，例如高兴或惊讶
- 详细信息说明虚拟形象的作者和使用条件：谁可以使用、能否商用、修改或再分发。这些是文件中写明的内容，查看器不会检查是否遵守。展示他人的虚拟形象之前请先阅读

`vrm` 在打开第一个 VRM 时才被调用，因此没有 VRM 的页面不会加载这个库，压缩后的脚本约 38 kB。请按照上面的写法传入函数：这样打包工具会把它拆成单独的文件。

动作（`.vrma`）和跟随相机的视线尚未支持。

## 评论 {#comments}

传入 `comments` 后，可以对模型上的位置发表评论。评论由应用保存，详见[对文件的评论](./components/comments.md)。
先按列表中的加号，再按模型上的位置。使用键盘时，按 Enter 选择画面中央；也可以用按钮评论当前视角，而不指定位置。

```tsx file=src/Reviewed.tsx
import { ModelViewer, type ModelPlace } from '@soroe/model/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

export default function Reviewed() {
  const [threads, setThreads] = useState<CommentThread<ModelPlace>[]>([]);
  return (
    <ModelViewer
      src="/models/bracket.stl"
      label="A bracket"
      comments={{
        threads,
        onAdd: (text, place) => {
          const id = crypto.randomUUID();
          setThreads((all) => [...all, { id, place, entries: [{ id, name: 'You', text }] }]);
        },
      }}
    />
  );
}
```

- 旋转模型时，标记始终留在原来的位置；转到模型背后时会变淡
- `place` 是普通数据：文件坐标中的 `point`，以及发表评论时的 `camera`。在列表中选择评论会回到那个视角
- 换成较新的文件时，坐标保持不变。如果那里已没有模型的表面，评论仍留在列表中，并会加以说明。带动画的文件无法判断这一点，标记会留在原处
- 标记不会跟随动画中的部件移动

## 自定义相机 {#a-camera-of-your-own}

`view` 是某一侧的名称（最初的 `corner`，虚拟形象则为 `front`；以及 `front`、`back`、`left`、`right`、`top`、`bottom`）或一个相机。它改变时，查看器会转到那里。

```tsx file=src/Views.tsx
import { ModelViewer, type ModelCamera } from '@soroe/model/react';
import { Button } from '@soroe/ui/react';
import { useState } from 'react';

const HINGE: ModelCamera = { turn: 60, tilt: 10, distance: 0.3, target: [0.4, 0.2, 0] };

export default function Views() {
  const [view, setView] = useState<ModelCamera | 'front'>('front');
  return (
    <>
      <Button onClick={() => setView(HINGE)}>Show the hinge</Button>
      <ModelViewer src="/models/door.glb" label="A door" view={view} />
    </>
  );
}
```

- `turn` 是环绕模型的角度：0 是正面，90 是右侧
- `tilt` 是上下的角度：90 是从正上方往下看
- `distance` 为 1 时整个模型正好放得下，越近越小，范围是 0.05 到 6
- `target` 是相机所看的位置，从模型的中心算起，对角线的一半为 1

这些数字与模型和屏幕的大小无关，因此可以保存。不可能的相机（例如低于 −90 度或离模型太远）会变成最接近的可用相机。

## 压缩的模型 {#compressed-models}

用 meshopt 压缩的 glTF 可以直接打开。对于用 Draco 压缩的 glTF，应用需要提供 three.js 的解码器：

```sh
mkdir -p public/three
cp -r node_modules/three/examples/jsm/libs/draco public/three/
```

```tsx file=src/Packed.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Packed() {
  return <ModelViewer src="/models/house.glb" label="A house" assets="/three/" />;
}
```

更新 `three` 后请重新复制。无法显示 KTX2 纹理。

## 来自他人的模型 {#models-from-other-people}

模型里只有形状、图片和数字，没有会运行的内容。不过有三点值得了解：

- glTF 可以指定其他文件，例如纹理。查看器只从模型所在的网站获取这些文件，所以别人发来的模型无法让浏览器访问其他网站。以字节传入的 `.gltf` 必须包含全部内容，`.glb` 通常已经包含
- 很小的文件也可能要求很大的工作量，例如把同一个部件绘制一百万次。超过 2000 万个三角形、10 万个部件或 2 GB 图片的模型不会打开，并报告 `large`
- 模型在页面本身读取。打开非常大的模型时页面会停顿：请检查他人上传的文件的大小

## 在文件预览中 {#in-a-file-preview}

`modelFiles` 可以在 [`FilePreview`](./components/files.md#with-viewers) 中打开最大 50 MB 的模型。

```tsx file=src/Files.tsx
import { modelFiles } from '@soroe/model/react';
import { FilePreview, fontFiles, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Files({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[modelFiles, fontFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## 加载与失败 {#loading-and-failures}

`onLoad` 会告知模型的尺寸、三角形和动画。模型无法显示时，查看器会说明原因，并通过 `onError` 通知应用。`error.kind` 是以下之一：

| `kind`       | 原因                                                      |
| ------------ | --------------------------------------------------------- |
| `missing`    | 地址返回 404 或 410                                       |
| `network`    | 无法获取文件                                              |
| `invalid`    | 不是这些格式的模型，或者已损坏                            |
| `parts`      | 所需的其他文件不存在，或在其他网站上                      |
| `compressed` | 没有 `assets` 的 Draco，或 KTX2                           |
| `large`      | 超出页面能处理的量                                        |
| `engine`     | 无法加载 three.js 或 `vrm` 传入的库，或浏览器不支持 WebGL |
| `unknown`    | 其他情况                                                  |

## 文字与语言 {#words-and-language}

文字跟随 `UiProvider`：英语、日语或中文。`locale` 设置单个查看器的语言，`words` 替换个别文字：`words={{ details: 'About it' }}`。

## 在服务器上 {#on-a-server}

用打包工具构建应用时，样式随查看器一起提供。如果由 hono/jsx 在服务器上绘制页面，且没有处理 CSS 的打包工具，请在页面上放一次 `<ModelStyles />`。没有构建步骤的页面，请在 `@soroe/ui/styles.css` 之后引入 `@soroe/model/styles.css`。

## 尚未提供 {#not-here-yet}

测量、剖切、阴影、AR、FBX 和 USDZ。

## Props {#props}

<!-- props: ModelViewerProps -->

<!-- translated from: c282f4e0c8ed -->
