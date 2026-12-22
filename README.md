# iOS renders every image offscreen because of a redundant mask

React Native 0.89.1, New Architecture (Fabric), iOS.

When a view clips its content, `-[RCTViewComponentView invalidateLayer]` puts a
`CAShapeLayer` mask on each of its `UIImageView` subviews. `<Image>` always
clips, so every image gets one, even a plain square image with no radius and no
border. Core Animation has to render a masked layer offscreen, in its own render
pass, on every frame in which it is redrawn.

The mask matters when there is a border, or when padding insets the image. In
those cases the image needs a different shape from the container. Without either,
the container's own `cornerRadius` or mask already clips the image to the same
shape, and the mask only adds work.

The `square` and `circle` scenes show 40 plain images that move up and down, as
in a scroll. They have to move because the render server only redraws what
changes.

## Run it

```sh
cd ReproducerApp
yarn install
cd ios && bundle install && bundle exec pod install && cd ../..
```

The `Podfile` sets `RCT_USE_PREBUILT_RNCORE=0`, so React Native is built from
source and the optional patch below is compiled in.

In a debug build on a simulator, **Debug > Color Off-screen Rendered** or Xcode's
view debugger shows the masks. To count render passes, use a Release build on an
iPhone:

```sh
UDID=<iPhone udid>   # xcrun devicectl list devices
(cd ReproducerApp/ios && xcodebuild -workspace ReproducerApp.xcworkspace \
  -scheme ReproducerApp -configuration Release -destination generic/platform=iOS \
  -derivedDataPath build -allowProvisioningUpdates DEVELOPMENT_TEAM=<team id> build)
scripts/measure.sh $UDID square traces/stock-square.trace
scripts/measure.sh $UDID circle traces/stock-circle.trace
```

`scripts/measure.sh` records the GPU and Core Animation Server instruments with
`xctrace`, and `scripts/measure.py` prints the render passes per frame.

## With the fix

`ReproducerApp/patches-optional/react-native+0.89.1.patch` skips the mask when
there is no border and the image view covers its container. It isn't applied on
install. To toggle it, then rebuild with the `xcodebuild` command above (no
`pod install` needed):

```sh
cd ReproducerApp
npx patch-package --patch-dir patches-optional            # apply
npx patch-package --patch-dir patches-optional --reverse  # remove
```

## Results

iPhone 14, Release, 40 images, 60 fps in both builds:

|                                | stock       | patched     |
| ------------------------------ | ----------- | ----------- |
| square: render passes a frame  | 79          | **1**       |
| square: GPU active, per second | 153-160 ms  | **23 ms**   |
| circle: render passes a frame  | 79          | **1**       |
| circle: GPU active, per second | 223-228 ms  | **85 ms**   |

Two recordings each, five for the stock square scene. One of those five had 41
passes a frame and 112 ms, which isn't in the table; the other four had 79.

## Pixels

The `cases` scene shows each combination of radius, padding, border and shadow
(`screenshots/stock.png`, `screenshots/patched.png`, iPhone 17 simulator, iOS
27.3). The images with no radius, padding or a border are identical. The others
differ only in the antialiasing of their rounded edges, because stock antialiases
the same curve twice: once for the mask and once for the container.
