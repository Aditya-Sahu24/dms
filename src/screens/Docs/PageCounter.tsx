import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TouchableWithoutFeedback,
  Modal
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  Search,
  FileText,
  Eye,
  X,
  Hash,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { api } from "../../utils/Url";
import Header from "../../components/layout/Header";

type RootStackParamList = {
  PdfViewer: { uri: string };
  DocViewer: undefined;
  Home: undefined;
};

interface PdfFile {
  pdFid: number;
  pdfPath: string;
  pdfName: string;
}

interface PdfCountResult {
  sNo: number;
  pageSize: number;
  pdfName: string;
  filePath: string;
  pdfBase64?: string;
}

const PageCounter: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [pdfFiles, setPdfFiles] = useState<PdfFile[]>([]);
  const [selectedPdf, setSelectedPdf] = useState<string>('');
  const [selectedPdfName, setSelectedPdfName] = useState<string>('');
  const [result, setResult] = useState<PdfCountResult | null>(null);
  const [_loading, setLoading] = useState<boolean>(false);
  const [counting, setCounting] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [filteredPdfFiles, setFilteredPdfFiles] = useState<PdfFile[]>([]);

  useEffect(() => {
    fetchPdfFiles();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = pdfFiles.filter(file =>
        file.pdfName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        file.pdfPath?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredPdfFiles(filtered);
    } else {
      setFilteredPdfFiles(pdfFiles);
    }
  }, [searchQuery, pdfFiles]);

  const fetchPdfFiles = async (): Promise<void> => {
    setLoading(true);
    try {
      const collectData = { pdFid: -1, user_id: 0 };
      const response = await api.post<{ data: PdfFile[] }>(
        "DocFiles/GetDocFiles",
        collectData
      );
      const files = response.data?.data || [];
      setPdfFiles(files);
      setFilteredPdfFiles(files);
    } catch (error) {
      console.error('Error fetching PDF files:', error);
      Alert.alert('Error', 'Failed to fetch PDF files');
    } finally {
      setLoading(false);
    }
  };

  const handleCountPages = async (): Promise<void> => {
    if (!selectedPdf) {
      Alert.alert('Error', 'Please select a PDF file first');
      return;
    }

    setCounting(true);
    try {
      const payload = { filePath: selectedPdf };
      const response = await api.post<{ status: number; message: string; data: PdfCountResult }>(
        "SplitPdf/GetPageCountOfPdf",
        payload
      );

      if (response.data?.status === 1 && response.data.data) {
        setResult(response.data.data);
        Alert.alert('Success', `PDF has ${response.data.data.pageSize} pages`);
      } else {
        throw new Error(response.data?.message || 'Failed to count pages');
      }
    } catch (error: any) {
      console.error('Error counting PDF pages:', error);
      Alert.alert('Error', error.message || 'Failed to count PDF pages');
    } finally {
      setCounting(false);
    }
  };

  const handleViewPdf = (): void => {
    if (result?.filePath) {
      navigation.navigate('PdfViewer', { uri: result.filePath });
    } else {
      Alert.alert('Error', 'No PDF URL available');
    }
  };

  const handleClear = (): void => {
    setSelectedPdf('');
    setSelectedPdfName('');
    setResult(null);
    setSearchQuery('');
    setShowDropdown(false);
  };

  const handleSelectPdf = (pdfPath: string, pdfName: string): void => {
    setSelectedPdf(pdfPath);
    setSelectedPdfName(pdfName);
    setShowDropdown(false);
    setSearchQuery('');
    setResult(null);
  };

  const toggleDropdown = (): void => {
    setShowDropdown(!showDropdown);
    if (!showDropdown) setSearchQuery('');
  };

  const getSelectedFileDisplayName = (): string => {
    if (selectedPdfName) return selectedPdfName;
    const file = pdfFiles.find(f => f.pdfPath === selectedPdf);
    return file?.pdfName || selectedPdf || 'Select a PDF file';
  };

  return (
    <View style={styles.container}>
      <Header />

      <ScrollView
        style={styles.scrollView}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color="#1976D2" />
          </TouchableOpacity>
          <Text style={styles.title}>PDF Counter</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Select PDF File</Text>

          {/* DROPDOWN */}
          <View style={styles.dropdownContainer} pointerEvents="box-none">
            <TouchableOpacity style={styles.dropdownHeader} onPress={toggleDropdown}>
              <Text
                style={[
                  styles.dropdownHeaderText,
                  !selectedPdf && styles.dropdownPlaceholder,
                ]}
              >
                {getSelectedFileDisplayName()}
              </Text>
              {showDropdown ? (
                <ChevronUp size={20} color="#666" />
              ) : (
                <ChevronDown size={20} color="#666" />
              )}
            </TouchableOpacity>

            {showDropdown && (
              <Modal transparent animationType="fade" onRequestClose={() => setShowDropdown(false)}>
                <TouchableWithoutFeedback onPress={() => setShowDropdown(false)}>
                  <View style={styles.modalOverlay} />
                </TouchableWithoutFeedback>

                <View style={styles.dropdownModalContainer}>
                  <View style={styles.dropdownSearchContainer}>
                    <Search size={16} color="#666" style={styles.dropdownSearchIcon} />
                    <TextInput
                      style={styles.dropdownSearchInput}
                      placeholder="Search PDF files..."
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholderTextColor="#999"
                    />
                    {searchQuery ? (
                      <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <X size={16} color="#666" />
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <ScrollView
                    style={styles.dropdownOptions}
                    showsVerticalScrollIndicator={true}
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredPdfFiles.length > 0 ? (
                      filteredPdfFiles.map((file, index) => (
                        <TouchableOpacity
                          key={`${file.pdFid}-${index}`}
                          style={[
                            styles.dropdownOption,
                            selectedPdf === file.pdfPath && styles.dropdownOptionSelected,
                          ]}
                          onPress={() => handleSelectPdf(file.pdfPath, file.pdfName)}
                        >
                          <FileText size={16} color="#1976D2" style={styles.optionIcon} />
                          <View style={styles.optionTextContainer}>
                            <Text
                              style={[
                                styles.optionText,
                                selectedPdf === file.pdfPath && styles.optionTextSelected,
                              ]}
                            >
                              {file.pdfName || `File ${file.pdFid}`}
                            </Text>
                            <Text style={styles.optionSubText} numberOfLines={1}>
                              {file.pdfPath}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ))
                    ) : (
                      <View style={styles.noResultsContainer}>
                        <Text style={styles.noResultsText}>No PDF files found</Text>
                      </View>
                    )}
                  </ScrollView>
                </View>
              </Modal>
            )}

          </View>

          {selectedPdf && (
            <View style={styles.filePathContainer}>
              <FileText size={16} color="#666" style={styles.filePathIcon} />
              <Text style={styles.filePathText} numberOfLines={2}>
                {selectedPdf}
              </Text>
            </View>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[
                styles.button,
                styles.countButton,
                !selectedPdf && styles.buttonDisabled,
              ]}
              onPress={handleCountPages}
              disabled={!selectedPdf || counting}
            >
              {counting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Hash size={20} color="#fff" />
              )}
              <Text style={styles.buttonText}>
                {counting ? 'Counting...' : 'Count Pages'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.clearButton]}
              onPress={handleClear}
              disabled={counting}
            >
              <X size={20} color="#fff" />
              <Text style={styles.buttonText}>Clear</Text>
            </TouchableOpacity>
          </View>
        </View>

        {result && (
          <View style={styles.card}>
            <View style={styles.resultsHeader}>
              <Text style={styles.cardTitle}>Results</Text>
              <View style={styles.resultActions}>
                <TouchableOpacity style={styles.iconButton} onPress={handleViewPdf}>
                  <Eye size={20} color="#1976D2" />
                  <Text style={styles.iconButtonText}>View</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.resultContent}>
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>File Name:</Text>
                <Text style={styles.resultValue} numberOfLines={2}>
                  {result.pdfName || 'N/A'}
                </Text>
              </View>

              <View style={styles.pageCountContainer}>
                <Text style={styles.pageCountLabel}>Total Pages</Text>
                <Text style={styles.pageCountValue}>{result.pageSize}</Text>
              </View>

              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>File Path:</Text>
                <Text style={styles.resultValue} numberOfLines={3}>
                  {result.filePath || 'N/A'}
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollView: { flex: 1, padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  backButton: { padding: 8, borderRadius: 8, backgroundColor: '#E3F2FD' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1976D2', textAlign: 'center', flex: 1 },
  headerPlaceholder: { width: 40 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, marginBottom: 20, elevation: 3 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 16 },
  dropdownContainer: { marginBottom: 16, position: 'relative', zIndex: 9999 },
  dropdownHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fafafa', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 14 },
  dropdownHeaderText: { fontSize: 16, color: '#333', flex: 1 },
  dropdownPlaceholder: { color: '#999' },
  dropdownContent: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderTopWidth: 0, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, maxHeight: 300, elevation: 10, zIndex: 10000 },
  dropdownSearchContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  dropdownSearchIcon: { marginRight: 8 },
  dropdownSearchInput: { flex: 1, fontSize: 14, color: '#333', paddingVertical: 4 },
  dropdownOptions: { maxHeight: 250 },
  dropdownOption: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  dropdownOptionSelected: { backgroundColor: '#E3F2FD' },
  optionIcon: { marginRight: 12 },
  optionTextContainer: { flex: 1 },
  optionText: { fontSize: 14, fontWeight: '500', color: '#333', marginBottom: 2 },
  optionTextSelected: { color: '#1976D2', fontWeight: '600' },
  optionSubText: { fontSize: 12, color: '#666' },
  noResultsContainer: { padding: 20, alignItems: 'center' },
  noResultsText: { fontSize: 14, color: '#999' },
  filePathContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', padding: 12, borderRadius: 8, marginBottom: 20 },
  filePathIcon: { marginRight: 8 },
  filePathText: { flex: 1, fontSize: 14, color: '#666', fontStyle: 'italic' },
  buttonContainer: { flexDirection: 'row', gap: 12 },
  button: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, gap: 8 },
  countButton: { backgroundColor: '#1976D2' },
  clearButton: { backgroundColor: '#f44336' },
  buttonDisabled: { backgroundColor: '#ccc' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  resultsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  resultActions: { flexDirection: 'row', gap: 8 },
  iconButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E3F2FD', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, gap: 6 },
  iconButtonText: { color: '#1976D2', fontSize: 14, fontWeight: '600' },
  resultContent: { gap: 12 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  resultLabel: { fontSize: 14, fontWeight: '600', color: '#666', flex: 1 },
  resultValue: { fontSize: 14, color: '#333', flex: 2, textAlign: 'right' },
  pageCountContainer: { alignItems: 'center', padding: 24, backgroundColor: '#E8F5E8', borderRadius: 12, marginVertical: 8 },
  pageCountLabel: { fontSize: 16, fontWeight: '600', color: '#2E7D32', marginBottom: 8 },
  pageCountValue: { fontSize: 48, fontWeight: 'bold', color: '#2E7D32' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  dropdownModalContainer: {
    position: 'absolute',
    top: '25%', // adjust as needed
    left: '5%',
    right: '5%',
    backgroundColor: '#fff',
    borderRadius: 10,
    maxHeight: '50%',
    elevation: 10,
    paddingVertical: 10,
  },

});

export default PageCounter;
