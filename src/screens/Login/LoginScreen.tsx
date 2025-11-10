import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser } from '../../redux/slices/authSlice';
import { RootState, AppDispatch } from '../../redux/store';
import { useNavigation } from '@react-navigation/native';
import { Eye, EyeOff, RefreshCw } from 'lucide-react-native';

const LoginScreen = () => {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captchaText, setCaptchaText] = useState('');
  const [userCaptchaInput, setUserCaptchaInput] = useState('');
  const [errors, setErrors] = useState({
    userId: '',
    password: '',
    captcha: ''
  });

  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation();
  const { isLoading, isAuthenticated, error } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    // Generate captcha on component mount
    generateCaptcha();

    // Only navigate if authenticated
    if (isAuthenticated) {
      navigation.navigate('Home' as never);
    }
  }, [isAuthenticated, navigation]);

  // Generate random numeric captcha
  const generateCaptcha = () => {
    let result = '';
    const length = 6;

    for (let i = 0; i < length; i++) {
      result += Math.floor(Math.random() * 10); // Generate random number between 0-9
    }

    setCaptchaText(result);
    setUserCaptchaInput('');
  };

  // Validate form inputs
  const validateForm = () => {
    let valid = true;
    const newErrors = {
      userId: '',
      password: '',
      captcha: ''
    };

    if (!userId.trim()) {
      newErrors.userId = 'User ID is required';
      valid = false;
    }

    if (!password) {
      newErrors.password = 'Password is required';
      valid = false;
    }

    if (userCaptchaInput !== captchaText) {
      newErrors.captcha = 'Captcha does not match';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleLogin = () => {
    if (validateForm()) {
      dispatch(loginUser({ userId: userId, password }));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Logo Section */}
      <View style={styles.logoBox}>
        <Image source={require('../../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
        <Text style={styles.subTitle}>Digital Document Management System Software</Text>
      </View>

      {/* Login Form Card */}
      <View style={styles.card}>
        <Text style={styles.loginTitle}>Login</Text>

        <View>
          <TextInput
            placeholder="User ID"
            style={[styles.input, errors.userId ? styles.inputError : null]}
            onChangeText={(text) => {
              setUserId(text);
              if (errors.userId) setErrors({ ...errors, userId: '' });
            }}
            value={userId}
            placeholderTextColor="#999"
            autoCapitalize="none"
          />
          {errors.userId ? <Text style={styles.errorText}>{errors.userId}</Text> : null}
        </View>

        <View>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="Password"
              style={[styles.input, styles.passwordInput, errors.password ? styles.inputError : null]}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: '' });
              }}
              value={password}
              secureTextEntry={!showPassword}
              placeholderTextColor="#999"
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={24} color="#999" />
              ) : (
                <Eye size={24} color="#999" />
              )}
            </TouchableOpacity>
          </View>
          {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
        </View>

        {/* Captcha Section */}
        <View style={styles.captchaContainer}>
          <View style={styles.captchaDisplayContainer}>
            <Text style={styles.captchaText}>{captchaText}</Text>
            <TouchableOpacity onPress={generateCaptcha} style={styles.refreshButton}>
              <RefreshCw size={24} color="#0077cc" />
            </TouchableOpacity>
          </View>

          <TextInput
            placeholder="Enter captcha"
            style={[styles.input, errors.captcha ? styles.inputError : null]}
            onChangeText={(text) => {
              // Only allow numeric input
              const numericText = text.replace(/[^0-9]/g, '');
              setUserCaptchaInput(numericText);
              if (errors.captcha) setErrors({ ...errors, captcha: '' });
            }}
            value={userCaptchaInput}
            placeholderTextColor="#999"
            keyboardType="numeric"
            maxLength={6}
          />
          {errors.captcha ? <Text style={styles.errorText}>{errors.captcha}</Text> : null}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={isLoading}>
          {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login</Text>}
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <Text style={styles.footer}>Powered by MSSPL © 2025</Text>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#edf1f7',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  logoBox: {
    marginBottom: 30,
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 10,
  },
  subTitle: {
    fontSize: 16,
    color: '#555',
    fontWeight: '500',
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  loginTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#222',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#f6f8fa',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    color: '#333',
  },
  inputError: {
    borderColor: 'red',
  },
  passwordContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 50, // Space for the eye icon
  },
  eyeIcon: {
    position: 'absolute',
    right: 15,
    zIndex: 1,
  },
  captchaContainer: {
    marginBottom: 15,
  },
  captchaDisplayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  captchaText: {
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 3,
    color: '#333',
  },
  refreshButton: {
    padding: 5,
  },
  button: {
    backgroundColor: '#0077cc',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#0077cc',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  error: {
    color: 'red',
    marginBottom: 10,
    textAlign: 'center',
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginBottom: 10,
  },
  footer: {
    marginTop: 30,
    fontSize: 14,
    color: '#888',
    fontWeight: '500',
  },
});

export default LoginScreen;














