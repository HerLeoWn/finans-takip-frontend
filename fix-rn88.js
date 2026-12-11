const fs = require('fs');

const gradleFile = 'node_modules/@react-native/gradle-plugin/settings.gradle.kts';
if (fs.existsSync(gradleFile)) {
  let g = fs.readFileSync(gradleFile, 'utf8');
  g = g.replace('version "1.0.0"', 'version "0.8.0"');
  fs.writeFileSync(gradleFile, g);
  console.log('[OK] settings.gradle.kts guncellendi');
}

const widgetFile = 'node_modules/react-native-android-widget/android/src/main/java/com/reactnativeandroidwidget/builder/widget/BaseWidget.java';
if (fs.existsSync(widgetFile)) {
  let c = fs.readFileSync(widgetFile, 'utf8');
  if (c.includes('CSSBackgroundDrawable')) {
    c = c.replace(/^import .*CSSBackgroundDrawable;$/gm, 'import android.graphics.drawable.GradientDrawable;');
    c = c.replace(/private CSSBackgroundDrawable mReactViewBackground;/g, 'private GradientDrawable mReactViewBackground;');
    c = c.replace(/private CSSBackgroundDrawable getReactViewBackground\(\)/g, 'private GradientDrawable getReactViewBackground()');
    c = c.replace(/new CSSBackgroundDrawable\(view\.getContext\(\)\)/g, 'new GradientDrawable()');
    c = c.replace(/getReactViewBackground\(\)\.setBorderColor\([\s\S]*?\);/g, '');
    c = c.replace(
      /getReactViewBackground\(\)\.setBorderWidth\(Spacing\.LEFT[\s\S]*?Spacing\.BOTTOM[^\n]*;/g,
      'getReactViewBackground().setStroke(dpToPx(borderWidth.getDouble("top")), props.hasKey("borderColor") ? Color.parseColor(props.getString("borderColor")) : Color.TRANSPARENT);'
    );
    c = c.replace(
      /getReactViewBackground\(\)\.setBorderRadius\(BorderRadiusProp\.BORDER_TOP_RIGHT_RADIUS[\s\S]*?BORDER_TOP_LEFT_RADIUS[^\n]*;/g,
      'float tl=(float)dpToPx(borderRadius.getDouble("topLeft")),tr=(float)dpToPx(borderRadius.getDouble("topRight")),br=(float)dpToPx(borderRadius.getDouble("bottomRight")),bl=(float)dpToPx(borderRadius.getDouble("bottomLeft"));getReactViewBackground().setCornerRadii(new float[]{tl,tl,tr,tr,br,br,bl,bl});'
    );
    c = c.replace(/getReactViewBackground\(\)\.setBorderStyle\([^\n]*;/g, '');
    fs.writeFileSync(widgetFile, c);
    console.log('[OK] BaseWidget.java guncellendi');
  } else {
    console.log('[OK] BaseWidget.java zaten guncel');
  }
}
