import Constants from 'expo-constants';
import { registerRootComponent } from 'expo';
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import App from './App';
import { widgetTaskHandler } from './src/widget/widgetTaskHandler';

registerRootComponent(App);
if (Constants.appOwnership !== 'expo') { registerWidgetTaskHandler(widgetTaskHandler); }
