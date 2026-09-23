import { Alert, Button, Spinner, Typography } from 'heroui-native';
import { RefreshCw } from 'lucide-react-native';
import { View } from 'react-native';

export function LoadingState({ label = 'Loading your workday…' }: { label?: string }) {
  return (
    <View className="bg-background flex-1 items-center justify-center gap-3 p-8">
      <Spinner size="lg" />
      <Typography className="text-muted text-sm">{label}</Typography>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View className="bg-background flex-1 justify-center p-5">
      <Alert status="danger">
        <Alert.Content>
          <Alert.Title>Couldn’t load your work</Alert.Title>
          <Alert.Description>{message}</Alert.Description>
        </Alert.Content>
      </Alert>
      {onRetry ? (
        <Button className="mt-4" onPress={onRetry} variant="secondary">
          <RefreshCw size={17} />
          <Button.Label>Try again</Button.Label>
        </Button>
      ) : null}
    </View>
  );
}
