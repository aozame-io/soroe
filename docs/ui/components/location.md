# Location

`LocationButton` asks where the device is: to find shops nearby, or to fill in an address. It hands the location to the
app and sends nothing anywhere.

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

- The browser asks the person only after a press, never when the page opens. Beside the button, a word on what the
  location is for helps them decide
- The button waits while the browser asks and measures. Screen readers hear when the location is found
- Always leave another way, such as the field above: many people say no, and a computer is often wrong by kilometers

<!-- props: LocationButton -->

## What the app gets

A `CurrentLocation` has:

- `latitude` and `longitude`, in degrees
- `accuracy`: it is right to so many meters. Show it, or ask the person to check, before something is sent to that place
- `altitude`, in meters, or `undefined` where the device cannot tell
- `time`: when it was measured, as `Date.now()` counts

A location says a lot about a person. Send no more of it than you need: two decimals of a degree are about a kilometer,
three about a hundred meters.

The components ask once for each press. They do not follow a person who moves.

## When there is no location

The reason shows beside the button as an alert, with what to do next. `onError` gets it as one of four words:

- `denied`: the person, a setting of the browser or of the device, or the page around an `<iframe>` said no
- `unavailable`: the device does not know where it is
- `timeout`: it took longer than `timeout`, which is 15 seconds. The time the person takes to answer does not count, up to
  2 minutes
- `unsupported`: the page is not on `https` (or `localhost`), or the browser has no location

A browser that was told no may not ask again, so the person has to change the setting. Where the app knows a better next
step, it says so with `errors`. When another site shows your page in an `<iframe>`, that
`<iframe>` needs `allow="geolocation"`.

## Your own button

`useCurrentLocation` is the same without anything drawn, for a button on a map or a screen of your own. It gives the
`state` (`idle` or `locating`), the last `location`, the `error`, and `locate`. Call `locate` from a press, so that the
person knows why the browser asks.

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

`source` puts another way to find the location in place of the browser: a fixed place in a test, or the location of the
shell your app runs in.
