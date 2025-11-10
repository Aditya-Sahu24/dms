export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  TotalDocument: undefined;
  TotalType: undefined;
  TotalIndex: undefined;
  TotalSplit: undefined;
  DocViewer: undefined;
  PageCounter: undefined;
  DepartmentDocs: { deptId: number; label: string };
  PdfViewer: { uri: string }; // New screen for PDF viewing
  // Add other screens here
};

// This allows type checking for the navigation prop
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
