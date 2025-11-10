/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Dimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import dayjs from "dayjs";
import { api } from "../../utils/Url";
import {
  Search,
  X,
  Filter,
  ChevronDown,
  ChevronUp,
  FileText,
  Eye,
  FileSearch,
} from "lucide-react-native";
import Header from "../../components/layout/Header";
import { getUserData } from "../../utils/GetUserData";

interface DocFile {
  docMid: number;
  pdfName: string;
  keywords: string;
  entryDate: string;
  subFtype: string;
  pdfPath?: string;
}

interface DocumentData {
  docMid: number;
  fileNo: string;
  fileDef: string;
  synopsis: string;
  fDate: string;
  complt: string | null;
  fileType: string | null;
  fileType_Name: string;
  divisionid: number;
  department_Name: string;
  fileTypId: number;
  member_DocFiles: DocFile[];
}

interface Department {
  id: number;
  nodeID: number;
  name: string;
  titleID: number;
}

interface FileType {
  docID: number;
  doc_Name: string;
  doc_shortname: string;
  session_year: string;
  entry_Date: string;
  inst_ID: number;
  parentDocId: number | null;
  parentLevel: number | null;
  userId: number | null;
  parentDoc_Name: string | null;
  srn: number;
}

interface ApiResponse<T> {
  data: T;
  isSuccess?: boolean;
}

type RootStackParamList = {
  PdfViewer: { uri: string };
  DocViewer: undefined;
};

const { width: screenWidth } = Dimensions.get("window");

const DocViewer: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [_allDocuments, setAllDocuments] = useState<DocumentData[]>([]);
  const [tableData, setTableData] = useState<DocFile[]>([]);
  const [filteredData, setFilteredData] = useState<DocFile[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedFileType, setSelectedFileType] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(
    null
  );
  const [selectedSynopsis, setSelectedSynopsis] = useState<string | null>(null);
  const [selectedFileNo, setSelectedFileNo] = useState<string | null>(null);

  const [fileTypeOptions, setFileTypeOptions] = useState<FileType[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<Department[]>([]);
  const [synopsisOptions, setSynopsisOptions] = useState<string[]>([]);
  const [fileNoOptions, setFileNoOptions] = useState<string[]>([]);

  const [filtersExpanded, setFiltersExpanded] = useState<boolean>(true);

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [
    searchQuery,
    selectedFileType,
    selectedDepartment,
    selectedSynopsis,
    selectedFileNo,
    tableData,
  ]);

  const fetchAllData = async (): Promise<void> => {
    setLoading(true);
    try {
      await Promise.all([fetchDocuments(), fetchDepartments(), fetchFileTypes()]);
    } catch (error) {
      console.error("Error fetching initial data:", error);
      Alert.alert("Error", "Failed to fetch initial data");
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async (): Promise<void> => {
    try {
      const collectData = {
        docMid: -1,
        fileTypId: selectedFileType ? Number(selectedFileType) : -1,
        divisionid: selectedDepartment ? Number(selectedDepartment) : -1,
        subsubjId: -1,
        user_Id: -1,
        fileNo: selectedFileNo || "",
        synopsis: selectedSynopsis || "",
        complt: "",
      };

      const response = await api.post<ApiResponse<DocumentData[]>>(
        "DocMangr/GetDocMangr",
        collectData
      );

      const documents = response.data?.data || [];
      setAllDocuments(documents);
      generateAutoCompleteOptions(documents);

      const allDocFiles: DocFile[] = [];
      documents.forEach((doc: DocumentData) => {
        if (doc.member_DocFiles && doc.member_DocFiles.length > 0) {
          allDocFiles.push(...doc.member_DocFiles);
        }
      });
      setTableData(allDocFiles);
      setFilteredData(allDocFiles);
    } catch (error) {
      console.error("Error fetching documents:", error);
      Alert.alert("Error", "Failed to fetch documents");
    }
  };

  const fetchDepartments = async (): Promise<void> => {
    try {
      const user =await getUserData();
      const collectData = {
        id: user ? user.departmentId : -1,
        nodeID: -1,
        titleID: -1,
      };

      const response = await api.post<ApiResponse<Department[]>>(
        "NewNodeMaster/GetNewNodeMaster",
        collectData
      );
      setDepartmentOptions(response.data?.data || []);
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  };

  const fetchFileTypes = async (): Promise<void> => {
    try {
      const collectData = {
        docID: -1,
        parentDocId: -1,
        userId: "",
      };

      const response = await api.post<ApiResponse<FileType[]>>(
        "OtherDocType/GetOtherDocType",
        collectData
      );
      setFileTypeOptions(response.data?.data || []);
    } catch (error) {
      console.error("Error fetching file types:", error);
    }
  };

  const generateAutoCompleteOptions = (documents: DocumentData[]): void => {
    const synopses = Array.from(
      new Set(documents.map((doc) => doc.synopsis).filter(Boolean))
    ) as string[];
    setSynopsisOptions(synopses);

    const fileNos = Array.from(
      new Set(documents.map((doc) => doc.fileNo).filter(Boolean))
    ) as string[];
    setFileNoOptions(fileNos);
  };

  const applyFilters = (): void => {
    let filtered = [...tableData];
    if (searchQuery) {
      filtered = filtered.filter(
        (item) =>
          item.pdfName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.keywords?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.subFtype?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedFileType || selectedDepartment || selectedSynopsis || selectedFileNo) {
      fetchDocumentsWithFilters();
    } else {
      setFilteredData(filtered);
    }
  };

  const fetchDocumentsWithFilters = async (): Promise<void> => {
    try {
      const collectData = {
        docMid: -1,
        fileTypId: selectedFileType ? Number(selectedFileType) : -1,
        divisionid: selectedDepartment ? Number(selectedDepartment) : -1,
        subsubjId: -1,
        user_Id: -1,
        fileNo: selectedFileNo || "",
        synopsis: selectedSynopsis || "",
        complt: "",
      };

      const response = await api.post<ApiResponse<DocumentData[]>>(
        "DocMangr/GetDocMangr",
        collectData
      );

      const documents = response.data?.data || [];
      const allDocFiles: DocFile[] = [];
      documents.forEach((doc: DocumentData) => {
        if (doc.member_DocFiles && doc.member_DocFiles.length > 0) {
          allDocFiles.push(...doc.member_DocFiles);
        }
      });

      let finalFiltered = allDocFiles;
      if (searchQuery) {
        finalFiltered = allDocFiles.filter(
          (item) =>
            item.pdfName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.keywords?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.subFtype?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }

      setFilteredData(finalFiltered);
    } catch (error) {
      console.error("Error fetching filtered documents:", error);
      Alert.alert("Error", "Failed to fetch filtered documents");
    }
  };

  const handleResetFilters = (): void => {
    setSearchQuery("");
    setSelectedFileType(null);
    setSelectedDepartment(null);
    setSelectedSynopsis(null);
    setSelectedFileNo(null);
    setFilteredData(tableData);
  };

  const handleViewPdf = (pdfPath: string | undefined): void => {
    if (pdfPath) {
      navigation.navigate("PdfViewer", { uri: pdfPath });
    } else {
      Alert.alert("Error", "No PDF URL available");
    }
  };

  const onRefresh = async (): Promise<void> => {
    setRefreshing(true);
    await fetchAllData();
    setRefreshing(false);
  };

  const formatDate = (dateString: string): string => {
    return dayjs(dateString).isValid()
      ? dayjs(dateString).format("DD-MM-YYYY")
      : "N/A";
  };

  const FilterDropdown: React.FC<any> = ({
    value,
    onValueChange,
    options,
    placeholder,
    labelKey = "name",
    valueKey = "id",
  }) => (
    <View style={styles.dropdownContainer}>
      <Text style={styles.dropdownLabel}>{placeholder}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <TouchableOpacity
          style={[styles.dropdownOption, !value && styles.dropdownOptionSelected]}
          onPress={() => onValueChange(null)}
        >
          <Text
            style={[
              styles.dropdownOptionText,
              !value && styles.dropdownOptionTextSelected,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        {options.map((option: any, index: number) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.dropdownOption,
              value === option[valueKey]?.toString() &&
                styles.dropdownOptionSelected,
            ]}
            onPress={() => onValueChange(option[valueKey]?.toString())}
          >
            <Text
              style={[
                styles.dropdownOptionText,
                value === option[valueKey]?.toString() &&
                  styles.dropdownOptionTextSelected,
              ]}
            >
              {option[labelKey]}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const StringFilterDropdown: React.FC<any> = ({
    value,
    onValueChange,
    options,
    placeholder,
  }) => (
    <View style={styles.dropdownContainer}>
      <Text style={styles.dropdownLabel}>{placeholder}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <TouchableOpacity
          style={[styles.dropdownOption, !value && styles.dropdownOptionSelected]}
          onPress={() => onValueChange(null)}
        >
          <Text
            style={[
              styles.dropdownOptionText,
              !value && styles.dropdownOptionTextSelected,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        {options.map((option: string, index: number) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.dropdownOption,
              value === option && styles.dropdownOptionSelected,
            ]}
            onPress={() => onValueChange(option)}
          >
            <Text
              style={[
                styles.dropdownOptionText,
                value === option && styles.dropdownOptionTextSelected,
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#1976D2" />
        <Text style={styles.loadingText}>Loading documents...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header />

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Search */}
        <View style={styles.searchContainer}>
          <Search size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by PDF name, keywords, file type..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#999"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <X size={20} color="#666" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filters */}
        <TouchableOpacity
          style={styles.filtersHeader}
          onPress={() => setFiltersExpanded(!filtersExpanded)}
        >
          <View style={styles.filtersTitleContainer}>
            <Filter size={20} color="#1976D2" />
            <Text style={styles.filtersTitle}>Filters</Text>
          </View>
          {filtersExpanded ? (
            <ChevronUp size={24} color="#1976D2" />
          ) : (
            <ChevronDown size={24} color="#1976D2" />
          )}
        </TouchableOpacity>

        {filtersExpanded && (
          <View style={styles.filtersContainer}>
            <FilterDropdown
              value={selectedDepartment}
              onValueChange={setSelectedDepartment}
              options={departmentOptions}
              placeholder="Department"
            />

            <StringFilterDropdown
              value={selectedSynopsis}
              onValueChange={setSelectedSynopsis}
              options={synopsisOptions}
              placeholder="File Name"
            />

            <FilterDropdown
              value={selectedFileType}
              onValueChange={setSelectedFileType}
              options={fileTypeOptions}
              placeholder="File Type"
              labelKey="doc_Name"
              valueKey="docID"
            />

            <StringFilterDropdown
              value={selectedFileNo}
              onValueChange={setSelectedFileNo}
              options={fileNoOptions}
              placeholder="File No"
            />

            <TouchableOpacity
              style={styles.resetButton}
              onPress={handleResetFilters}
            >
              <Text style={styles.resetButtonText}>Reset All Filters</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.resultsContainer}>
          <Text style={styles.resultsText}>
            {filteredData.length} document(s) found
          </Text>
        </View>

        {/* Data Table */}
        {filteredData.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View
              style={[styles.tableContainer, { minWidth: screenWidth * 1.5 }]}
            >
              <View style={styles.tableHeader}>
                <View style={[styles.tableCell, styles.srNoCell]}>
                  <Text style={styles.tableHeaderText}>Sr. No.</Text>
                </View>
                <View style={[styles.tableCell, styles.equalCell]}>
                  <Text style={styles.tableHeaderText}>PDF Name</Text>
                </View>
                <View style={[styles.tableCell, styles.equalCell]}>
                  <Text style={styles.tableHeaderText}>Keywords</Text>
                </View>
                <View style={[styles.tableCell, styles.equalCell]}>
                  <Text style={styles.tableHeaderText}>Entry Date</Text>
                </View>
                <View style={[styles.tableCell, styles.equalCell]}>
                  <Text style={styles.tableHeaderText}>File Type</Text>
                </View>
                <View style={[styles.tableCell, styles.equalCell]}>
                  <Text style={styles.tableHeaderText}>Actions</Text>
                </View>
              </View>

              <ScrollView style={styles.tableBody} showsVerticalScrollIndicator>
                {filteredData.map((item, index) => (
                  <View key={`${item.docMid}-${index}`} style={styles.tableRow}>
                    <View style={[styles.tableCell, styles.srNoCell]}>
                      <Text style={styles.tableCellText}>{index + 1}</Text>
                    </View>
                    <View style={[styles.tableCell, styles.equalCell]}>
                      <View style={styles.pdfNameContainer}>
                        <FileText size={16} color="#f44336" />
                        <Text style={styles.pdfNameText}>{item.pdfName}</Text>
                      </View>
                    </View>
                    <View style={[styles.tableCell, styles.equalCell]}>
                      <Text style={styles.tableCellText}>
                        {item.keywords || "N/A"}
                      </Text>
                    </View>
                    <View style={[styles.tableCell, styles.equalCell]}>
                      <Text style={styles.tableCellText}>
                        {formatDate(item.entryDate)}
                      </Text>
                    </View>
                    <View style={[styles.tableCell, styles.equalCell]}>
                      <Text style={styles.tableCellText}>
                        {item.subFtype || "N/A"}
                      </Text>
                    </View>
                    <View style={[styles.tableCell, styles.equalCell]}>
                      <TouchableOpacity
                        style={styles.viewButton}
                        onPress={() => handleViewPdf(item.pdfPath)}
                        disabled={!item.pdfPath}
                      >
                        <Eye size={16} color="#fff" />
                        <Text style={styles.viewButtonText}>View</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </ScrollView>
        )}

        {filteredData.length === 0 && (
          <View style={styles.emptyState}>
            <FileSearch size={48} color="#ccc" />
            <Text style={styles.emptyStateText}>
              {tableData.length === 0
                ? "No documents found"
                : "No documents match your filters"}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 8, fontSize: 16, color: "#555" },
  scrollView: { padding: 10 },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
    elevation: 1,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: "#333" },
  filtersHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 6,
  },
  filtersTitleContainer: { flexDirection: "row", alignItems: "center" },
  filtersTitle: { fontSize: 16, fontWeight: "600", marginLeft: 6, color: "#1976D2" },
  filtersContainer: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 1,
  },
  dropdownContainer: { marginBottom: 8 },
  dropdownLabel: { fontSize: 14, fontWeight: "500", marginBottom: 4, color: "#333" },
  dropdownOption: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
  },
  dropdownOptionSelected: { backgroundColor: "#1976D2" },
  dropdownOptionText: { fontSize: 13, color: "#333" },
  dropdownOptionTextSelected: { color: "#fff" },
  resetButton: {
    backgroundColor: "#f44336",
    borderRadius: 6,
    paddingVertical: 8,
    alignItems: "center",
    marginTop: 8,
  },
  resetButtonText: { color: "#fff", fontWeight: "600" },
  resultsContainer: { marginVertical: 8, alignItems: "flex-end" },
  resultsText: { fontSize: 13, color: "#666" },
  tableContainer: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8 },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#1976D2",
    paddingVertical: 10,
    alignItems: "center",
  },
  tableCell: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  equalCell: { width: 140 },
  srNoCell: { width: 80 },
  tableHeaderText: { color: "#fff", fontWeight: "700", fontSize: 13, textAlign: "center" },
  tableBody: { maxHeight: 450 },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#eee",
    paddingVertical: 8,
    alignItems: "center",
  },
  tableCellText: { fontSize: 13, color: "#333", textAlign: "center" },
  pdfNameContainer: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  pdfNameText: { marginLeft: 6, color: "#1976D2", fontWeight: "600" },
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1976D2",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  viewButtonText: { color: "#fff", fontSize: 13, marginLeft: 4, fontWeight: "500" },
  emptyState: { alignItems: "center", justifyContent: "center", marginTop: 30 },
  emptyStateText: { marginTop: 10, color: "#999", fontSize: 15 },
});

export default DocViewer;







// /* eslint-disable react-hooks/exhaustive-deps */
// import React, { useEffect, useState } from "react";
// import {
//   View,
//   Text,
//   TextInput,
//   ScrollView,
//   StyleSheet,
//   TouchableOpacity,
//   ActivityIndicator,
//   Alert,
//   RefreshControl,
//   Dimensions,
// } from "react-native";
// import { useNavigation } from "@react-navigation/native";
// import { NativeStackNavigationProp } from "@react-navigation/native-stack";
// import dayjs from "dayjs";
// import { api } from "../../utils/Url";
// import {
//   Search,
//   X,
//   Filter,
//   ChevronDown,
//   ChevronUp,
//   FileText,
//   Eye,
//   FileSearch,
// } from "lucide-react-native";
// import Header from "../../components/layout/Header";

// // Types
// interface DocFile {
//   docMid: number;
//   pdfName: string;
//   keywords: string;
//   entryDate: string;
//   subFtype: string;
//   pdfPath?: string;
// }

// interface DocumentData {
//   docMid: number;
//   fileNo: string;
//   fileDef: string;
//   synopsis: string;
//   fDate: string;
//   complt: string | null;
//   fileType: string | null;
//   fileType_Name: string;
//   divisionid: number;
//   department_Name: string;
//   fileTypId: number;
//   member_DocFiles: DocFile[];
// }

// interface Department {
//   id: number;
//   nodeID: number;
//   name: string;
//   titleID: number;
// }

// interface FileType {
//   docID: number;
//   doc_Name: string;
//   doc_shortname: string;
//   session_year: string;
//   entry_Date: string;
//   inst_ID: number;
//   parentDocId: number | null;
//   parentLevel: number | null;
//   userId: number | null;
//   parentDoc_Name: string | null;
//   srn: number;
// }

// interface ApiResponse<T> {
//   data: T;
//   isSuccess?: boolean;
// }

// type RootStackParamList = {
//   PdfViewer: { uri: string };
//   DocViewer: undefined;
// };

// const { width: screenWidth } = Dimensions.get('window');

// const DocViewer: React.FC = () => {
//   const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  
//   const [_allDocuments, setAllDocuments] = useState<DocumentData[]>([]);
//   const [tableData, setTableData] = useState<DocFile[]>([]);
//   const [filteredData, setFilteredData] = useState<DocFile[]>([]);
//   const [loading, setLoading] = useState<boolean>(false);
//   const [refreshing, setRefreshing] = useState<boolean>(false);
  
//   // Filter states
//   const [searchQuery, setSearchQuery] = useState<string>("");
//   const [selectedFileType, setSelectedFileType] = useState<string | null>(null);
//   const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
//   const [selectedSynopsis, setSelectedSynopsis] = useState<string | null>(null);
//   const [selectedFileNo, setSelectedFileNo] = useState<string | null>(null);
  
//   // Options for filters
//   const [fileTypeOptions, setFileTypeOptions] = useState<FileType[]>([]);
//   const [departmentOptions, setDepartmentOptions] = useState<Department[]>([]);
//   const [synopsisOptions, setSynopsisOptions] = useState<string[]>([]);
//   const [fileNoOptions, setFileNoOptions] = useState<string[]>([]);
  
//   // UI states
//   const [filtersExpanded, setFiltersExpanded] = useState<boolean>(true);

//   // Fetch all initial data
//   useEffect(() => {
//     fetchAllData();
//   }, []);

//   // Apply filters whenever filter states change
//   useEffect(() => {
//     applyFilters();
//   }, [searchQuery, selectedFileType, selectedDepartment, selectedSynopsis, selectedFileNo, tableData]);

//   const fetchAllData = async (): Promise<void> => {
//     setLoading(true);
//     try {
//       await Promise.all([
//         fetchDocuments(),
//         fetchDepartments(),
//         fetchFileTypes()
//       ]);
//     } catch (error) {
//       console.error("Error fetching initial data:", error);
//       Alert.alert("Error", "Failed to fetch initial data");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchDocuments = async (): Promise<void> => {
//     try {
//       const collectData = {
//         docMid: -1,
//         fileTypId: selectedFileType ? Number(selectedFileType) : -1,
//         divisionid: selectedDepartment ? Number(selectedDepartment) : -1,
//         subsubjId: -1,
//         user_Id: -1,
//         fileNo: selectedFileNo || "",
//         synopsis: selectedSynopsis || "",
//         complt: "",
//       };

//       const response = await api.post<ApiResponse<DocumentData[]>>(
//         "DocMangr/GetDocMangr",
//         collectData
//       );
      
//       const documents = response.data?.data || [];
//       setAllDocuments(documents);

//       // Generate autocomplete options
//       generateAutoCompleteOptions(documents);

//       // Combine all member_DocFiles
//       const allDocFiles: DocFile[] = [];
//       documents.forEach((doc: DocumentData) => {
//         if (doc.member_DocFiles && doc.member_DocFiles.length > 0) {
//           allDocFiles.push(...doc.member_DocFiles);
//         }
//       });
//       setTableData(allDocFiles);
//       setFilteredData(allDocFiles); // Initialize filtered data

//     } catch (error) {
//       console.error("Error fetching documents:", error);
//       Alert.alert("Error", "Failed to fetch documents");
//     }
//   };

//   const fetchDepartments = async (): Promise<void> => {
//     try {
//       const collectData = {
//         id: -1,
//         nodeID: -1,
//         titleID: -1,
//       };
      
//       const response = await api.post<ApiResponse<Department[]>>(
//         "NewNodeMaster/GetNewNodeMaster", 
//         collectData
//       );
//       setDepartmentOptions(response.data?.data || []);
//     } catch (error) {
//       console.error("Error fetching departments:", error);
//     }
//   };

//   const fetchFileTypes = async (): Promise<void> => {
//     try {
//       const collectData = {
//         docID: -1,
//         parentDocId: -1,
//         userId: ""
//       };
      
//       const response = await api.post<ApiResponse<FileType[]>>(
//         "OtherDocType/GetOtherDocType",
//         collectData
//       );
//       setFileTypeOptions(response.data?.data || []);
//     } catch (error) {
//       console.error("Error fetching file types:", error);
//     }
//   };

//   const generateAutoCompleteOptions = (documents: DocumentData[]): void => {
//     // Synopsis options
//     const synopses = Array.from(new Set(documents
//       .map(doc => doc.synopsis)
//       .filter(Boolean))) as string[];
//     setSynopsisOptions(synopses);

//     // File No options
//     const fileNos = Array.from(new Set(documents
//       .map(doc => doc.fileNo)
//       .filter(Boolean))) as string[];
//     setFileNoOptions(fileNos);
//   };

//   const applyFilters = (): void => {
//     let filtered = [...tableData];

//     // Search query filter
//     if (searchQuery) {
//       filtered = filtered.filter(item =>
//         item.pdfName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//         item.keywords?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//         item.subFtype?.toLowerCase().includes(searchQuery.toLowerCase())
//       );
//     }

//     // Apply other filters by refetching data when they change
//     if (selectedFileType || selectedDepartment || selectedSynopsis || selectedFileNo) {
//       fetchDocumentsWithFilters();
//     } else {
//       setFilteredData(filtered);
//     }
//   };

//   const fetchDocumentsWithFilters = async (): Promise<void> => {
//     try {
//       const collectData = {
//         docMid: -1,
//         fileTypId: selectedFileType ? Number(selectedFileType) : -1,
//         divisionid: selectedDepartment ? Number(selectedDepartment) : -1,
//         subsubjId: -1,
//         user_Id: -1,
//         fileNo: selectedFileNo || "",
//         synopsis: selectedSynopsis || "",
//         complt: "",
//       };

//       const response = await api.post<ApiResponse<DocumentData[]>>(
//         "DocMangr/GetDocMangr",
//         collectData
//       );
      
//       const documents = response.data?.data || [];
      
//       // Combine all member_DocFiles from filtered documents
//       const allDocFiles: DocFile[] = [];
//       documents.forEach((doc: DocumentData) => {
//         if (doc.member_DocFiles && doc.member_DocFiles.length > 0) {
//           allDocFiles.push(...doc.member_DocFiles);
//         }
//       });

//       // Apply search filter to the API filtered results
//       let finalFiltered = allDocFiles;
//       if (searchQuery) {
//         finalFiltered = allDocFiles.filter(item =>
//           item.pdfName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//           item.keywords?.toLowerCase().includes(searchQuery.toLowerCase()) ||
//           item.subFtype?.toLowerCase().includes(searchQuery.toLowerCase())
//         );
//       }

//       setFilteredData(finalFiltered);
//     } catch (error) {
//       console.error("Error fetching filtered documents:", error);
//       Alert.alert("Error", "Failed to fetch filtered documents");
//     }
//   };

//   const handleResetFilters = (): void => {
//     setSearchQuery("");
//     setSelectedFileType(null);
//     setSelectedDepartment(null);
//     setSelectedSynopsis(null);
//     setSelectedFileNo(null);
//     // Reset to show all data
//     setFilteredData(tableData);
//   };

//   const handleViewPdf = (pdfPath: string | undefined): void => {
//     if (pdfPath) {
//       navigation.navigate("PdfViewer", { uri: pdfPath });
//     } else {
//       Alert.alert("Error", "No PDF URL available");
//     }
//   };

//   const onRefresh = async (): Promise<void> => {
//     setRefreshing(true);
//     await fetchAllData();
//     setRefreshing(false);
//   };

//   const formatDate = (dateString: string): string => {
//     return dayjs(dateString).isValid() ? dayjs(dateString).format("DD-MM-YYYY") : "N/A";
//   };

//   // Filter Dropdown Component
//   const FilterDropdown: React.FC<{
//     value: string | null;
//     onValueChange: (value: string | null) => void;
//     options: any[];
//     placeholder: string;
//     labelKey?: string;
//     valueKey?: string;
//   }> = ({ 
//     value, 
//     onValueChange, 
//     options, 
//     placeholder,
//     labelKey = "name",
//     valueKey = "id"
//   }) => (
//     <View style={styles.dropdownContainer}>
//       <Text style={styles.dropdownLabel}>{placeholder}</Text>
//       <ScrollView style={styles.dropdown} horizontal showsHorizontalScrollIndicator={false}>
//         <TouchableOpacity
//           style={[styles.dropdownOption, !value && styles.dropdownOptionSelected]}
//           onPress={() => onValueChange(null)}
//         >
//           <Text style={[styles.dropdownOptionText, !value && styles.dropdownOptionTextSelected]}>
//             All
//           </Text>
//         </TouchableOpacity>
//         {options.map((option, index) => (
//           <TouchableOpacity
//             key={index}
//             style={[
//               styles.dropdownOption,
//               value === option[valueKey]?.toString() && styles.dropdownOptionSelected
//             ]}
//             onPress={() => onValueChange(option[valueKey]?.toString())}
//           >
//             <Text style={[
//               styles.dropdownOptionText,
//               value === option[valueKey]?.toString() && styles.dropdownOptionTextSelected
//             ]}>
//               {option[labelKey]}
//             </Text>
//           </TouchableOpacity>
//         ))}
//       </ScrollView>
//     </View>
//   );

//   // String Filter Dropdown Component
//   const StringFilterDropdown: React.FC<{
//     value: string | null;
//     onValueChange: (value: string | null) => void;
//     options: string[];
//     placeholder: string;
//   }> = ({ 
//     value, 
//     onValueChange, 
//     options, 
//     placeholder 
//   }) => (
//     <View style={styles.dropdownContainer}>
//       <Text style={styles.dropdownLabel}>{placeholder}</Text>
//       <ScrollView style={styles.dropdown} horizontal showsHorizontalScrollIndicator={false}>
//         <TouchableOpacity
//           style={[styles.dropdownOption, !value && styles.dropdownOptionSelected]}
//           onPress={() => onValueChange(null)}
//         >
//           <Text style={[styles.dropdownOptionText, !value && styles.dropdownOptionTextSelected]}>
//             All
//           </Text>
//         </TouchableOpacity>
//         {options.map((option, index) => (
//           <TouchableOpacity
//             key={index}
//             style={[
//               styles.dropdownOption,
//               value === option && styles.dropdownOptionSelected
//             ]}
//             onPress={() => onValueChange(option)}
//           >
//             <Text style={[
//               styles.dropdownOptionText,
//               value === option && styles.dropdownOptionTextSelected
//             ]}>
//               {option}
//             </Text>
//           </TouchableOpacity>
//         ))}
//       </ScrollView>
//     </View>
//   );

//   if (loading) {
//     return (
//       <View style={styles.centerContainer}>
//         <ActivityIndicator size="large" color="#1976D2" />
//         <Text style={styles.loadingText}>Loading documents...</Text>
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       {/* Header */}
//       <Header/>

//       <ScrollView
//         style={styles.scrollView}
//         refreshControl={
//           <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//         }
//       >
//         {/* Search Bar */}
//         <View style={styles.searchContainer}>
//           <Search size={20} color="#666" style={styles.searchIcon} />
//           <TextInput
//             style={styles.searchInput}
//             placeholder="Search by PDF name, keywords, file type..."
//             value={searchQuery}
//             onChangeText={setSearchQuery}
//             placeholderTextColor="#999"
//           />
//           {searchQuery ? (
//             <TouchableOpacity onPress={() => setSearchQuery("")}>
//               <X size={20} color="#666" />
//             </TouchableOpacity>
//           ) : null}
//         </View>

//         {/* Filters Section */}
//         <TouchableOpacity 
//           style={styles.filtersHeader}
//           onPress={() => setFiltersExpanded(!filtersExpanded)}
//         >
//           <View style={styles.filtersTitleContainer}>
//             <Filter size={20} color="#1976D2" />
//             <Text style={styles.filtersTitle}>Filters</Text>
//           </View>
//           {filtersExpanded ? <ChevronUp size={24} color="#1976D2" /> : <ChevronDown size={24} color="#1976D2" />}
//         </TouchableOpacity>

//         {filtersExpanded && (
//           <View style={styles.filtersContainer}>
//             <FilterDropdown
//               value={selectedDepartment}
//               onValueChange={setSelectedDepartment}
//               options={departmentOptions}
//               placeholder="Department"
//             />

//             <StringFilterDropdown
//               value={selectedSynopsis}
//               onValueChange={setSelectedSynopsis}
//               options={synopsisOptions}
//               placeholder="File Name"
//             />

//             <FilterDropdown
//               value={selectedFileType}
//               onValueChange={setSelectedFileType}
//               options={fileTypeOptions}
//               placeholder="File Type"
//               labelKey="doc_Name"
//               valueKey="docID"
//             />

//             <StringFilterDropdown
//               value={selectedFileNo}
//               onValueChange={setSelectedFileNo}
//               options={fileNoOptions}
//               placeholder="File No"
//             />

//             <TouchableOpacity style={styles.resetButton} onPress={handleResetFilters}>
//               <Text style={styles.resetButtonText}>Reset All Filters</Text>
//             </TouchableOpacity>
//           </View>
//         )}

//         {/* Results Count */}
//         <View style={styles.resultsContainer}>
//           <Text style={styles.resultsText}>
//             {filteredData.length} document(s) found
//           </Text>
//         </View>

//         {/* Table Header */}
//         {filteredData.length > 0 && (
//           <View style={styles.tableContainer}>
//             <View style={styles.tableHeader}>
//               <View style={[styles.tableCell, styles.pdfNameCell]}>
//                 <Text style={styles.tableHeaderText}>PDF Name</Text>
//               </View>
//               <View style={[styles.tableCell, styles.keywordsCell]}>
//                 <Text style={styles.tableHeaderText}>Keywords</Text>
//               </View>
//               <View style={[styles.tableCell, styles.dateCell]}>
//                 <Text style={styles.tableHeaderText}>Entry Date</Text>
//               </View>
//               <View style={[styles.tableCell, styles.fileTypeCell]}>
//                 <Text style={styles.tableHeaderText}>File Type</Text>
//               </View>
//               <View style={[styles.tableCell, styles.actionsCell]}>
//                 <Text style={styles.tableHeaderText}>Actions</Text>
//               </View>
//             </View>

//             {/* Table Rows */}
//             <ScrollView style={styles.tableBody}>
//               {filteredData.map((item, index) => (
//                 <View key={`${item.docMid}-${index}`} style={styles.tableRow}>
//                   <View style={[styles.tableCell, styles.pdfNameCell]}>
//                     <View style={styles.pdfNameContainer}>
//                       <FileText size={16} color="#f44336" />
//                       <Text style={styles.pdfNameText} numberOfLines={2}>
//                         {item.pdfName}
//                       </Text>
//                     </View>
//                   </View>
//                   <View style={[styles.tableCell, styles.keywordsCell]}>
//                     <Text style={styles.tableCellText} numberOfLines={2}>
//                       {item.keywords || "N/A"}
//                     </Text>
//                   </View>
//                   <View style={[styles.tableCell, styles.dateCell]}>
//                     <Text style={styles.tableCellText}>
//                       {formatDate(item.entryDate)}
//                     </Text>
//                   </View>
//                   <View style={[styles.tableCell, styles.fileTypeCell]}>
//                     <Text style={styles.tableCellText} numberOfLines={2}>
//                       {item.subFtype || "N/A"}
//                     </Text>
//                   </View>
//                   <View style={[styles.tableCell, styles.actionsCell]}>
//                     <TouchableOpacity 
//                       style={styles.viewButton}
//                       onPress={() => handleViewPdf(item.pdfPath)}
//                       disabled={!item.pdfPath}
//                     >
//                       <Eye size={16} color="#fff" />
//                       <Text style={styles.viewButtonText}>View</Text>
//                     </TouchableOpacity>
//                   </View>
//                 </View>
//               ))}
//             </ScrollView>
//           </View>
//         )}

//         {/* Empty State */}
//         {filteredData.length === 0 && (
//           <View style={styles.emptyState}>
//             <FileSearch size={48} color="#ccc" />
//             <Text style={styles.emptyStateText}>
//               {tableData.length === 0 ? "No documents found" : "No documents match your filters"}
//             </Text>
//           </View>
//         )}
//       </ScrollView>
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: "#f5f5f5",
//   },
//   centerContainer: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     backgroundColor: "#f5f5f5",
//   },
//   loadingText: {
//     marginTop: 10,
//     fontSize: 16,
//     color: "#666",
//   },
//   header: {
//     backgroundColor: "#1976D2",
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     elevation: 4,
//   },
//   backButton: {
//     marginRight: 16,
//   },
//   headerTitle: {
//     color: "#fff",
//     fontSize: 18,
//     fontWeight: "600",
//   },
//   scrollView: {
//     flex: 1,
//   },
//   searchContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#fff",
//     margin: 16,
//     paddingHorizontal: 12,
//     borderRadius: 8,
//     elevation: 2,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.2,
//     shadowRadius: 2,
//   },
//   searchIcon: {
//     marginRight: 8,
//   },
//   searchInput: {
//     flex: 1,
//     paddingVertical: 12,
//     fontSize: 16,
//     color: "#333",
//   },
//   filtersHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     backgroundColor: "#fff",
//     marginHorizontal: 16,
//     marginBottom: 8,
//     borderRadius: 8,
//     elevation: 2,
//   },
//   filtersTitleContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   filtersTitle: {
//     fontSize: 16,
//     fontWeight: "600",
//     marginLeft: 8,
//     color: "#1976D2",
//   },
//   filtersContainer: {
//     backgroundColor: "#fff",
//     marginHorizontal: 16,
//     marginBottom: 16,
//     padding: 16,
//     borderRadius: 8,
//     elevation: 2,
//   },
//   dropdownContainer: {
//     marginBottom: 16,
//   },
//   dropdownLabel: {
//     fontSize: 14,
//     fontWeight: "600",
//     marginBottom: 8,
//     color: "#333",
//   },
//   dropdown: {
//     maxHeight: 40,
//   },
//   dropdownOption: {
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     backgroundColor: "#f5f5f5",
//     borderRadius: 20,
//     marginRight: 8,
//     borderWidth: 1,
//     borderColor: "#e0e0e0",
//   },
//   dropdownOptionSelected: {
//     backgroundColor: "#1976D2",
//     borderColor: "#1976D2",
//   },
//   dropdownOptionText: {
//     fontSize: 14,
//     color: "#666",
//   },
//   dropdownOptionTextSelected: {
//     color: "#fff",
//     fontWeight: "500",
//   },
//   resetButton: {
//     backgroundColor: "#ff6b6b",
//     paddingVertical: 12,
//     borderRadius: 8,
//     alignItems: "center",
//     marginTop: 8,
//   },
//   resetButtonText: {
//     color: "#fff",
//     fontSize: 16,
//     fontWeight: "600",
//   },
//   resultsContainer: {
//     paddingHorizontal: 16,
//     marginBottom: 16,
//   },
//   resultsText: {
//     fontSize: 14,
//     color: "#666",
//     textAlign: "center",
//   },
//   // Table Styles
//   tableContainer: {
//     backgroundColor: "#fff",
//     marginHorizontal: 16,
//     marginBottom: 16,
//     borderRadius: 8,
//     elevation: 2,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.2,
//     shadowRadius: 2,
//     overflow: "hidden",
//     maxHeight: 500,
//   },
//   tableHeader: {
//     flexDirection: "row",
//     backgroundColor: "#1976D2",
//     paddingVertical: 12,
//     paddingHorizontal: 8,
//     borderBottomWidth: 1,
//     borderBottomColor: "#e0e0e0",
//   },
//   tableHeaderText: {
//     color: "#fff",
//     fontSize: 14,
//     fontWeight: "600",
//     textAlign: "center",
//   },
//   tableBody: {
//     maxHeight: 400,
//   },
//   tableRow: {
//     flexDirection: "row",
//     borderBottomWidth: 1,
//     borderBottomColor: "#f0f0f0",
//     paddingVertical: 12,
//     paddingHorizontal: 8,
//     minHeight: 60,
//   },
//   tableCell: {
//     justifyContent: "center",
//     paddingHorizontal: 4,
//   },
//   tableCellText: {
//     fontSize: 12,
//     color: "#333",
//     textAlign: "center",
//   },
//   // Cell widths - adjust based on screen size
//   pdfNameCell: {
//     width: screenWidth * 0.28,
//   },
//   keywordsCell: {
//     width: screenWidth * 0.22,
//   },
//   dateCell: {
//     width: screenWidth * 0.15,
//   },
//   fileTypeCell: {
//     width: screenWidth * 0.15,
//   },
//   actionsCell: {
//     width: screenWidth * 0.15,
//   },
//   pdfNameContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     flex: 1,
//   },
//   pdfNameText: {
//     fontSize: 12,
//     color: "#333",
//     marginLeft: 4,
//     flex: 1,
//   },
//   viewButton: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#1976D2",
//     paddingHorizontal: 8,
//     paddingVertical: 6,
//     borderRadius: 4,
//     justifyContent: "center",
//   },
//   viewButtonText: {
//     color: "#fff",
//     fontSize: 12,
//     fontWeight: "500",
//     marginLeft: 4,
//   },
//   emptyState: {
//     alignItems: "center",
//     justifyContent: "center",
//     paddingVertical: 60,
//     paddingHorizontal: 40,
//   },
//   emptyStateText: {
//     fontSize: 16,
//     color: "#999",
//     textAlign: "center",
//     marginTop: 16,
//   },
// });

// export default DocViewer;
