import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);

if (Platform.OS === 'android' && Constants.appOwnership !== 'expo') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  const { widgetTaskHandler } = require('./src/widget/widgetTaskHandler');
  registerWidgetTaskHandler(widgetTaskHandler);
}
