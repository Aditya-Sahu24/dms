import AsyncStorage from '@react-native-async-storage/async-storage';

export const getUserData = async () => {
  const user = await AsyncStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};
