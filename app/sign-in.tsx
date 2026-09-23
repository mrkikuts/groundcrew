import { Redirect } from 'expo-router';
import { Button, Input, Label, TextField, Typography, useThemeColor } from 'heroui-native';
import { Leaf, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { LoadingState } from '@/components/ScreenState';
import { useAuth } from '@/lib/auth-context';

export default function SignInScreen() {
  const { isLoading, user, sendCode, verifyCode } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accentForeground = useThemeColor('accent-foreground');

  if (isLoading) return <LoadingState label="Opening Goldman Stocks…" />;
  if (user) return <Redirect href="/(tabs)" />;

  async function submit() {
    setError(null);
    setSubmitting(true);
    try {
      if (codeSent) {
        await verifyCode(email.trim(), code.trim());
      } else {
        await sendCode(email.trim());
        setCodeSent(true);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign-in failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="bg-background flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerClassName="min-h-full justify-center px-6 py-safe-or-8"
        keyboardShouldPersistTaps="handled"
      >
        <View className="mx-auto w-full max-w-md">
          <View className="bg-accent mb-8 h-16 w-16 items-center justify-center rounded-2xl shadow-md">
            <Leaf color={accentForeground} size={32} strokeWidth={2.4} />
          </View>
          <Typography className="text-foreground text-3xl font-bold tracking-tight">
            Goldman Stocks
          </Typography>
          <Typography className="text-muted mt-2 text-base">
            Sign in to see your assigned work.
          </Typography>

          <View className="mt-8 gap-5">
            <TextField isRequired>
              <Label>Email</Label>
              <Input
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder="you@company.com"
                editable={!codeSent}
              />
            </TextField>

            {codeSent ? (
              <TextField isRequired>
                <Label>6-digit code</Label>
                <Input
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  maxLength={6}
                  placeholder="000000"
                />
              </TextField>
            ) : null}

            {error ? <Typography className="text-danger text-sm">{error}</Typography> : null}

            <Button
              size="lg"
              onPress={submit}
              isDisabled={submitting || !email.trim() || (codeSent && code.length !== 6)}
            >
              <Mail color={accentForeground} size={18} />
              <Button.Label>
                {submitting ? 'Please wait…' : codeSent ? 'Verify & continue' : 'Email me a code'}
              </Button.Label>
            </Button>

            {codeSent ? (
              <Button
                variant="ghost"
                onPress={() => {
                  setCodeSent(false);
                  setCode('');
                  setError(null);
                }}
              >
                <Button.Label>Use a different email</Button.Label>
              </Button>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
