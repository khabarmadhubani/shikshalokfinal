import { Platform, ScrollView, ScrollViewProps } from "react-native";

// Safe import — KeyboardAwareScrollView requires native module not available in Expo Go
let KeyboardAwareScrollView: React.ComponentType<any> = ScrollView;
try {
  KeyboardAwareScrollView = require("react-native-keyboard-controller").KeyboardAwareScrollView;
} catch {
  // fall back to plain ScrollView
}

type Props = ScrollViewProps & {
  keyboardShouldPersistTaps?: "always" | "never" | "handled";
  children?: React.ReactNode;
};

export function KeyboardAwareScrollViewCompat({
  children,
  keyboardShouldPersistTaps = "handled",
  ...props
}: Props) {
  if (Platform.OS === "web") {
    return (
      <ScrollView keyboardShouldPersistTaps={keyboardShouldPersistTaps} {...props}>
        {children}
      </ScrollView>
    );
  }
  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      {...props}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}
