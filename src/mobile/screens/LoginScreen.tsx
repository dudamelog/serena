import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Shield, User } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Logo, commonText, touchFeedback } from '../components/ui';
import { TermsModal } from '../components/TermsModal';
import { useApp } from '../context/AppContext';
import { colors, fonts, gradients, radii, shadows } from '../theme';

type Step = 'login' | 'register' | '2fa' | 'forgot' | 'reset';

export function LoginScreen() {
  const {
    isHydrated,
    isLoggedIn,
    pendingAuth,
    requestAuthCode,
    resendAuthCode,
    verifyAuthCode,
    requestPasswordReset,
    resetPassword,
  } = useApp();
  const params = useLocalSearchParams<{ resetToken?: string | string[] }>();
  const resetToken = Array.isArray(params.resetToken) ? params.resetToken[0] : params.resetToken;
  const [localResetToken, setLocalResetToken] = useState('');
  const effectiveResetToken = resetToken || localResetToken;
  const [step, setStep] = useState<Step>(resetToken ? 'reset' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (resetToken) setStep('reset');
  }, [resetToken]);

  if (isHydrated && isLoggedIn) return <Redirect href="/" />;

  const startAuth = async (purpose: 'login' | 'register') => {
    if (loading) return;
    setError('');
    setInfo('');
    if (!email || !password || (purpose === 'register' && !name.trim())) {
      setError('Preencha todos os campos.');
      return;
    }
    if (password.length < (purpose === 'register' ? 6 : 4)) {
      setError(purpose === 'register' ? 'A senha deve ter no mínimo 6 caracteres.' : 'Senha muito curta.');
      return;
    }
    if (purpose === 'register' && !acceptedTerms) {
      setError('Leia e aceite os Termos de Serviço para criar a conta.');
      return;
    }
    setLoading(true);
    const result = await requestAuthCode({
      email,
      password,
      name: purpose === 'register' ? name.trim() : undefined,
      purpose,
    });
    setLoading(false);
    if (result.ok) {
      setCode('');
      setStep('2fa');
      setInfo('Código enviado. Confira seu e-mail.');
    }
    else setError(result.message || 'Não foi possível iniciar a autenticação.');
  };

  const finishAuth = async () => {
    if (loading) return;
    setError('');
    setInfo('');
    if (code.length !== 6) {
      setError('Digite o código de 6 dígitos.');
      return;
    }
    setLoading(true);
    const result = await verifyAuthCode(code);
    setLoading(false);
    if (result.ok) router.replace('/');
    else setError(result.message || 'Código inválido.');
  };

  const resendCode = async () => {
    setError('');
    setInfo('');
    setResending(true);
    const result = await resendAuthCode();
    setResending(false);
    if (result.ok) setInfo(result.message || 'Código reenviado.');
    else setError(result.message || 'Não foi possível reenviar o código.');
  };

  const sendPasswordReset = async () => {
    if (loading) return;
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Informe o e-mail cadastrado.');
      return;
    }
    setLoading(true);
    const result = await requestPasswordReset(email);
    setLoading(false);
    if (result.ok) {
      setInfo(result.message || 'Confira seu e-mail.');
      if (result.resetToken) {
        setLocalResetToken(result.resetToken);
        setPassword('');
        setStep('reset');
      }
    }
    else setError(result.message || 'Não foi possível enviar o link.');
  };

  const finishPasswordReset = async () => {
    if (loading) return;
    setError('');
    setInfo('');
    if (!effectiveResetToken) {
      setError('Link de redefinição inválido.');
      return;
    }
    if (password.length < 6) {
      setError('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }
    setLoading(true);
    const result = await resetPassword(effectiveResetToken, password);
    setLoading(false);
    if (result.ok) {
      setPassword('');
      setStep('login');
      setInfo(result.message || 'Senha atualizada.');
      router.replace('/login');
    } else {
      setError(result.message || 'Não foi possível atualizar a senha.');
    }
  };

  return (
    <LinearGradient colors={gradients.ambient} style={styles.background}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.panel}>
              <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
                <View style={styles.heroLogo}>
                  <Logo size={42} variant="wordmark" />
                </View>
                <Text style={styles.heroSubtitle}>Sua jornada de autogestão começa aqui</Text>
              </LinearGradient>

              <View style={styles.form}>
                {step === '2fa' ? (
                  <>
                    <View style={styles.shieldIcon}>
                      <Shield size={30} color={colors.primaryStrong} />
                    </View>
                    <Text style={styles.formTitle}>Verificação por e-mail</Text>
                    <Text style={styles.formHint}>
                      Enviamos um código para {pendingAuth?.email || email}.
                    </Text>
                    <InputRow
                      icon={<Shield size={18} color={colors.primaryStrong} />}
                      value={code}
                      onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      keyboardType="number-pad"
                      textAlign="center"
                      style={styles.codeInput}
                      returnKeyType="go"
                      onSubmitEditing={finishAuth}
                    />
                    {pendingAuth?.devCode ? (
                      <Text style={styles.demoHint}>Ambiente local: use o código {pendingAuth.devCode}.</Text>
                    ) : null}
                    {info ? <Text style={styles.infoText}>{info}</Text> : null}
                    {error ? <Text style={commonText.error}>{error}</Text> : null}
                    <PrimaryAction loading={loading} label="Confirmar Código" onPress={finishAuth} />
                    <Pressable accessibilityLabel="Reenviar código" accessibilityRole="button" disabled={resending} onPress={resendCode} style={({ pressed }) => [styles.linkButton, touchFeedback(pressed, resending)]}>
                      <Text style={styles.linkText}>{resending ? 'Reenviando...' : 'Reenviar código'}</Text>
                    </Pressable>
                    <Pressable accessibilityLabel="Voltar ao login" accessibilityRole="button" onPress={() => setStep('login')} style={({ pressed }) => [styles.linkButton, touchFeedback(pressed)]}>
                      <Text style={styles.linkText}>Voltar</Text>
                    </Pressable>
                  </>
                ) : step === 'forgot' ? (
                  <>
                    <Text style={styles.formTitle}>Recuperar senha</Text>
                    <Text style={styles.formHint}>Enviaremos um link seguro para o e-mail cadastrado.</Text>
                    <InputRow icon={<Mail size={18} color={colors.primaryStrong} />} value={email} onChangeText={setEmail} onSubmitEditing={sendPasswordReset} placeholder="seu@email.com" keyboardType="email-address" autoCapitalize="none" returnKeyType="send" />
                    {info ? <Text style={styles.infoText}>{info}</Text> : null}
                    {error ? <Text style={commonText.error}>{error}</Text> : null}
                    <PrimaryAction loading={loading} label="Enviar link" onPress={sendPasswordReset} />
                    <Pressable accessibilityLabel="Voltar ao login" accessibilityRole="button" onPress={() => setStep('login')} style={({ pressed }) => [styles.linkButton, touchFeedback(pressed)]}>
                      <Text style={styles.linkText}>Voltar ao login</Text>
                    </Pressable>
                  </>
                ) : step === 'reset' ? (
                  <>
                    <Text style={styles.formTitle}>Criar nova senha</Text>
                    <Text style={styles.formHint}>Use pelo menos seis caracteres.</Text>
                    <PasswordInput value={password} onChangeText={setPassword} visible={showPassword} onToggle={() => setShowPassword((value) => !value)} onSubmitEditing={finishPasswordReset} />
                    {info ? <Text style={styles.infoText}>{info}</Text> : null}
                    {error ? <Text style={commonText.error}>{error}</Text> : null}
                    <PrimaryAction loading={loading} label="Atualizar senha" onPress={finishPasswordReset} />
                  </>
                ) : step === 'register' ? (
                  <>
                    <Text style={styles.formTitle}>Criar conta</Text>
                    <View style={styles.inputStack}>
                      <InputRow icon={<User size={18} color={colors.primaryStrong} />} value={name} onChangeText={setName} placeholder="Seu nome" autoCapitalize="words" />
                      <InputRow icon={<Mail size={18} color={colors.primaryStrong} />} value={email} onChangeText={setEmail} placeholder="seu@email.com" keyboardType="email-address" autoCapitalize="none" />
                      <PasswordInput value={password} onChangeText={setPassword} visible={showPassword} onToggle={() => setShowPassword((value) => !value)} onSubmitEditing={() => startAuth('register')} />
                    </View>
                    <Pressable accessibilityLabel="Li e aceito os Termos de Serviço e Privacidade." accessibilityRole="checkbox" accessibilityState={{ checked: acceptedTerms }} onPress={() => setAcceptedTerms((value) => !value)} style={({ pressed }) => [styles.termsRow, touchFeedback(pressed)]}>
                      <View style={[styles.checkbox, acceptedTerms && styles.checkboxSelected]}>
                        {acceptedTerms ? <Text style={styles.checkmark}>✓</Text> : null}
                      </View>
                      <Text style={styles.termsText}>Li e aceito os Termos de Serviço e Privacidade.</Text>
                    </Pressable>
                    <Pressable accessibilityLabel="Ler os termos completos" accessibilityRole="button" onPress={() => setShowTerms(true)} style={({ pressed }) => [styles.linkButton, touchFeedback(pressed)]}>
                      <Text style={styles.linkText}>Ler os termos completos</Text>
                    </Pressable>
                    {error ? <Text style={commonText.error}>{error}</Text> : null}
                    <PrimaryAction loading={loading} label="Criar Conta" onPress={() => startAuth('register')} />
                    <Pressable accessibilityLabel="Já tenho conta. Entrar" accessibilityRole="button" onPress={() => { setError(''); setInfo(''); setStep('login'); }} style={({ pressed }) => [styles.linkButton, touchFeedback(pressed)]}>
                      <Text style={styles.linkText}>Já tenho conta. Entrar</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Text style={styles.formTitle}>Bem-vindo(a)</Text>
                    <View style={styles.inputStack}>
                      <InputRow icon={<Mail size={18} color={colors.primaryStrong} />} value={email} onChangeText={setEmail} placeholder="seu@email.com" keyboardType="email-address" autoCapitalize="none" />
                      <PasswordInput value={password} onChangeText={setPassword} visible={showPassword} onToggle={() => setShowPassword((value) => !value)} onSubmitEditing={() => startAuth('login')} />
                    </View>
                    <Pressable accessibilityLabel="Esqueci minha senha" accessibilityRole="button" onPress={() => { setError(''); setInfo(''); setStep('forgot'); }} style={({ pressed }) => [styles.forgotButton, touchFeedback(pressed)]}>
                      <Text style={styles.linkText}>Esqueci minha senha</Text>
                    </Pressable>
                    {info ? <Text style={styles.infoText}>{info}</Text> : null}
                    {error ? <Text style={commonText.error}>{error}</Text> : null}
                    <PrimaryAction loading={loading} label="Entrar" onPress={() => startAuth('login')} />
                    <Pressable accessibilityLabel="Não tenho conta. Criar" accessibilityRole="button" onPress={() => { setError(''); setInfo(''); setStep('register'); }} style={({ pressed }) => [styles.linkButton, touchFeedback(pressed)]}>
                      <Text style={styles.linkText}>Não tenho conta. Criar</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <TermsModal visible={showTerms} onClose={() => setShowTerms(false)} />
    </LinearGradient>
  );
}

function PrimaryAction({ label, loading, onPress }: { label: string; loading: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" disabled={loading} onPress={onPress} style={({ pressed }) => [touchFeedback(pressed, loading), loading && styles.disabled]}>
      <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryAction}>
        <Text style={styles.primaryText}>{loading ? 'Aguarde...' : label}</Text>
        <ArrowRight size={18} color={colors.onAccent} />
      </LinearGradient>
    </Pressable>
  );
}

function PasswordInput({
  value,
  visible,
  onChangeText,
  onToggle,
  onSubmitEditing,
}: {
  value: string;
  visible: boolean;
  onChangeText: (value: string) => void;
  onToggle: () => void;
  onSubmitEditing: () => void;
}) {
  return (
    <View style={styles.inputRow}>
      <Lock size={18} color={colors.primaryStrong} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel="Senha"
        onSubmitEditing={onSubmitEditing}
        returnKeyType="go"
        secureTextEntry={!visible}
        placeholder="Sua senha"
        placeholderTextColor={colors.softMuted}
        style={styles.input}
      />
      <Pressable accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'} accessibilityRole="button" onPress={onToggle} hitSlop={10}>
        {visible ? <EyeOff size={17} color={colors.muted} /> : <Eye size={17} color={colors.muted} />}
      </Pressable>
    </View>
  );
}

function InputRow({
  icon,
  style,
  ...props
}: React.ComponentProps<typeof TextInput> & {
  icon: React.ReactNode;
}) {
  return (
    <View style={styles.inputRow}>
      {icon}
      <TextInput
        placeholderTextColor={colors.softMuted}
        style={[styles.input, style]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  panel: {
    backgroundColor: colors.glassStrong,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: 28,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
    ...shadows.card,
  },
  hero: {
    alignItems: 'center',
    paddingBottom: 30,
    paddingTop: 34,
  },
  heroLogo: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 64,
    paddingHorizontal: 18,
    ...shadows.card,
  },
  heroSubtitle: {
    color: colors.brandInk,
    fontFamily: fonts.body,
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  form: {
    gap: 16,
    padding: 26,
  },
  formTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 23,
  },
  formHint: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  shieldIcon: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: colors.lavender,
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  inputStack: {
    gap: 12,
  },
  inputRow: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  input: {
    color: colors.ink,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    minHeight: 48,
  },
  codeInput: {
    fontFamily: fonts.headingBold,
    fontSize: 22,
    letterSpacing: 8,
  },
  demoHint: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    textAlign: 'center',
  },
  infoText: {
    color: colors.success,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    textAlign: 'center',
  },
  primaryAction: {
    alignItems: 'center',
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 54,
    ...shadows.liquid,
  },
  primaryText: {
    color: colors.onAccent,
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  forgotButton: {
    alignSelf: 'flex-end',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  linkText: {
    color: colors.primaryStrong,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
  },
  termsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  checkbox: {
    alignItems: 'center',
    borderColor: colors.primaryStrong,
    borderRadius: 6,
    borderWidth: 2,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
  },
  checkmark: {
    color: colors.onAccent,
    fontFamily: fonts.headingBold,
    fontSize: 14,
  },
  termsText: {
    color: colors.muted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
});
