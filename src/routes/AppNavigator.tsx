import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/Home/HomeScreen';
import { RootStackParamList } from './types';
import LoginScreen from '../screens/Login/LoginScreen';
import TotalDocuments from '../screens/Docs/TotalDocument';
import DocumentType from '../screens/Docs/DocumentType';
import TotalIndexFile from '../screens/Docs/TotalIndexFile';

import DepartmentDocs from "../screens/Docs/DepartmentDocs"
import PdfViewer from '../components/common/PdfViewer';
import DocViewer from '../screens/Docs/DocViewer';
import PageCounter from '../screens/Docs/PageCounter';

// Create the navigator with the type parameter
const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <Stack.Navigator initialRouteName="Login">
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false }}
      // options={{ title: 'Welcome to DMS' }}
      />
      <Stack.Screen
        name="TotalDocument"
        component={TotalDocuments}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TotalType"
        component={DocumentType}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TotalIndex"
        component={TotalIndexFile}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TotalSplit"
        component={TotalIndexFile}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="DepartmentDocs"
        component={DepartmentDocs}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="DocViewer"
        component={DocViewer}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="PageCounter"
        component={PageCounter}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="PdfViewer"
        component={PdfViewer}
        options={{ headerShown: true, title: 'PDF Preview' }}
      />
    </Stack.Navigator>
  );
};

export default AppNavigator;
