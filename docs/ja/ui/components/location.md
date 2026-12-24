# 現在地

`LocationButton` は端末の現在地を調べます。近くの店を探すときや、住所を入れるときに使います。位置はアプリに渡すだけで、どこにも送りません。

```tsx file=src/Nearby.tsx
import { LocationButton, TextField, type CurrentLocation } from '@soroe/ui/react';
import { useState } from 'react';

export default function Nearby({ onSearch }: { onSearch: (query: string) => void }) {
  const [address, setAddress] = useState('');
  const near = ({ latitude, longitude }: CurrentLocation) => {
    setAddress('');
    onSearch(`${latitude.toFixed(3)},${longitude.toFixed(3)}`);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(address);
      }}
    >
      <TextField
        aria-label="Address"
        value={address}
        onChange={(e) => setAddress(e.currentTarget.value)}
      />
      <LocationButton onLocate={near} errors={{ denied: 'Type an address instead.' }} />
    </form>
  );
}
```

- ブラウザーが使う人に許可を尋ねるのは、ボタンを押したあとだけです。ページを開いただけでは尋ねません。位置を何に使うかをボタンの近くに書いておくと、使う人が決めやすくなります
- ブラウザーが尋ねている間と調べている間、ボタンは待ちます。見つかったことは読み上げソフトにも伝わります
- 上の例の欄のように、ほかの方法もいつも用意します。断る人は多く、パソコンでは何キロメートルもずれることがよくあります

<!-- props: LocationButton -->

## アプリに渡るもの {#what-the-app-gets}

`CurrentLocation` の中身は次のとおりです。

- `latitude` と `longitude`: 緯度と経度。単位は度です
- `accuracy`: 誤差。単位はメートルです。その場所に何かを送る前に、誤差を見せるか、使う人に確かめてもらいます
- `altitude`: 高さ。単位はメートルで、端末に分からなければ `undefined` です
- `time`: 調べた時刻。`Date.now()` と同じ数え方です

位置からは、その人のことがたくさん分かります。必要な細かさより詳しい位置は送らないでください。度の小数点以下 2 桁でおよそ 1 キロメートル、3 桁でおよそ 100 メートルの細かさです。

部品が調べるのは、ボタンを押すたびに 1 回です。動いている人の位置を追い続けることはしません。

## 現在地が分からなかったとき {#when-there-is-no-location}

理由と次にすることが、ボタンの横にアラートで出ます。`onError` には、理由が次の 4 つの語のどれかで渡ります。

- `denied`: 使う人、ブラウザーか端末の設定、`<iframe>` を置いたページのどれかが断った
- `unavailable`: 端末に現在地が分からない
- `timeout`: `timeout` の秒数（省くと 15 秒）より長くかかった。使う人が許可を答えるまでの時間は、2 分までは数えない
- `unsupported`: ページが `https`（か `localhost`）ではないか、ブラウザーに位置を調べる機能が無い

一度断られたブラウザーはもう尋ねないことがあり、そのときは使う人が設定を変える必要があります。アプリがもっとよい次の手を知っているなら、`errors` に文を渡して案内します。ページをほかのサイトに `<iframe>` で埋め込むときは、その `<iframe>` に `allow="geolocation"` が要ります。

## 自分で作るボタン {#your-own-button}

`useCurrentLocation` は、何も描かない同じ機能です。地図の上のボタンや、自分で作る画面に使います。`state`（`idle` か `locating`）、最後に見つかった `location`、`error` と、`locate` を返します。`locate` はボタンを押した中で呼びます。そうすれば、ブラウザーが尋ねる理由が使う人に分かります。

```tsx file=src/WhereAmI.tsx
import { Button, useCurrentLocation } from '@soroe/ui/react';

export default function WhereAmI() {
  const { state, location, error, locate } = useCurrentLocation({ accurate: true });
  return (
    <div>
      <Button busy={state === 'locating'} onClick={locate}>
        Where am I?
      </Button>
      <p role="status">{location && `Within ${Math.round(location.accuracy)} m`}</p>
      <p role="alert">{error && 'Your location could not be found.'}</p>
    </div>
  );
}
```

`source` を渡すと、ブラウザーの代わりに別の方法で現在地を調べます。テストで決まった場所を返すときや、アプリを動かしている枠の位置情報を使うときに渡します。

<!-- translated from: b3024136c0de -->
