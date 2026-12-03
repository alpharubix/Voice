import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  StatusBar,
  ActivityIndicator,
} from 'react-native';

import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/navigation.types';
import {
  selectFolder,
  listFolderFiles,
  FileItem,
  FolderResult,
} from '../../services/folderPicker';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

const DashboardScreen = ({ navigation }: Props) => {
  const [selectedFolder, setSelectedFolder] = useState<FolderResult | null>(null);
  const [folderFiles, setFolderFiles] = useState<FileItem[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState('Never');

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatLastModified = (timestamp: number): string => {
    if (!timestamp) return 'Unknown date';
    return (
      new Date(timestamp).toLocaleDateString() +
      ' ' +
      new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );
  };

  const handleFolderSelection = async () => {
    try {
      setIsLoadingFiles(true);
      const folder = await selectFolder();
      setSelectedFolder(folder);

      const files = await listFolderFiles(folder.uri);
      setFolderFiles(files);
    } catch (error: any) {
      if (error?.code !== 'CANCELLED') {
        Alert.alert('Folder Error', error?.message || 'Failed to access selected folder.');
      }
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleSyncToggle = () => {
    if (!selectedFolder) {
      Alert.alert('Folder Required', 'Please select a recording folder first.');
      return;
    }

    setSyncEnabled(previous => !previous);
  };

  const handleSyncNow = () => {
    if (!selectedFolder) {
      Alert.alert('Folder Required', 'Please select a recording folder first.');
      return;
    }

    setIsSyncing(true);

    setTimeout(() => {
      setIsSyncing(false);
      setLastSync(new Date().toLocaleString());

      Alert.alert(
        'Sync Complete',
        `Synchronized ${folderFiles.length} item(s) from ${selectedFolder.name}.`
      );
    }, 1500);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => navigation.replace('Login'),
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#F8FAFC" barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.username}>Admin 👋</Text>
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Application status */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View>
              <Text style={styles.cardLabel}>APPLICATION STATUS</Text>
              <Text style={styles.statusTitle}>Recording Sync</Text>
            </View>

            <View style={styles.activeBadge}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>Active</Text>
            </View>
          </View>

          <Text style={styles.statusDescription}>
            Manage your call recordings and synchronize them securely.
          </Text>
        </View>

        {/* Recording Folder Selection */}
        <Text style={styles.sectionTitle}>Recording Storage</Text>

        <View style={styles.card}>
          <View style={styles.cardRow}>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>📁</Text>
            </View>

            <View style={styles.cardInfo}>
              <Text style={styles.itemTitle}>Recording Folder</Text>
              <Text style={styles.itemDescription} numberOfLines={2}>
                {selectedFolder
                  ? selectedFolder.name
                  : 'No recording folder selected'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleFolderSelection}
            disabled={isLoadingFiles}
          >
            {isLoadingFiles ? (
              <ActivityIndicator color="#2563EB" size="small" />
            ) : (
              <Text style={styles.secondaryButtonText}>
                {selectedFolder ? 'Change Folder' : 'Select Folder via Android SAF'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Render Folder Contents if selected */}
        {selectedFolder && (
          <>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Folder Contents ({folderFiles.length})</Text>
              <TouchableOpacity onPress={handleFolderSelection}>
                <Text style={styles.refreshText}>Refresh</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              {folderFiles.length === 0 ? (
                <Text style={styles.emptyText}>No files found in this folder.</Text>
              ) : (
                folderFiles.map((file, index) => (
                  <View key={file.uri || index}>
                    <View style={styles.fileRow}>
                      <Text style={styles.fileIcon}>
                        {file.isDirectory ? '📁' : file.type.includes('audio') ? '🎙️' : '📄'}
                      </Text>
                      <View style={styles.fileDetails}>
                        <Text style={styles.fileName} numberOfLines={1}>
                          {file.name}
                        </Text>
                        <Text style={styles.fileMeta}>
                          {file.isDirectory ? 'Folder' : formatFileSize(file.size)} · {formatLastModified(file.lastModified)}
                        </Text>
                      </View>
                    </View>
                    {index < folderFiles.length - 1 && <View style={styles.fileDivider} />}
                  </View>
                ))
              )}
            </View>
          </>
        )}

        {/* Automatic Sync */}
        <Text style={styles.sectionTitle}>Synchronization</Text>

        <View style={styles.card}>
          <View style={styles.cardRow}>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>🔄</Text>
            </View>

            <View style={styles.cardInfo}>
              <Text style={styles.itemTitle}>Automatic Sync</Text>
              <Text style={styles.itemDescription}>
                Background synchronization
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.toggle,
                syncEnabled && styles.toggleActive,
              ]}
              onPress={handleSyncToggle}
            >
              <View
                style={[
                  styles.toggleCircle,
                  syncEnabled && styles.toggleCircleActive,
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <Text style={styles.itemDescription}>
            {syncEnabled
              ? 'Automatic synchronization is enabled.'
              : 'Automatic synchronization is disabled.'}
          </Text>
        </View>

        {/* Last Sync */}
        <Text style={styles.sectionTitle}>Sync Information</Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>LAST SYNCHRONIZATION</Text>
          <Text style={styles.lastSync}>{lastSync}</Text>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              (isSyncing || !selectedFolder) && styles.disabledButton,
            ]}
            onPress={handleSyncNow}
            disabled={isSyncing}
          >
            <Text style={styles.primaryButtonText}>
              {isSyncing ? 'Synchronizing...' : 'Sync Now'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          Call Recording Sync · Development Version
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 22,
    paddingTop: 35,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  greeting: {
    fontSize: 14,
    color: '#64748B',
  },
  username: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#0F172A',
    marginTop: 4,
  },
  logoutButton: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  logoutText: {
    color: '#DC2626',
    fontWeight: '600',
  },
  statusCard: {
    backgroundColor: '#1D4ED8',
    padding: 22,
    borderRadius: 16,
    marginBottom: 28,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '700',
    letterSpacing: 1,
  },
  statusTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  statusDescription: {
    fontSize: 13,
    color: '#DBEAFE',
    marginTop: 18,
    lineHeight: 20,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  activeDot: {
    height: 7,
    width: 7,
    borderRadius: 5,
    backgroundColor: '#16A34A',
    marginRight: 6,
  },
  activeText: {
    fontSize: 11,
    color: '#1D4ED8',
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 13,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshText: {
    color: '#2563EB',
    fontWeight: '600',
    fontSize: 13,
    marginBottom: 13,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 14,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    height: 45,
    width: 45,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 21,
  },
  cardInfo: {
    flex: 1,
    marginLeft: 13,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  itemDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  secondaryButtonText: {
    color: '#2563EB',
    fontWeight: '600',
    fontSize: 14,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  fileIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  fileMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
  },
  fileDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 4,
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 10,
  },
  toggle: {
    height: 26,
    width: 48,
    backgroundColor: '#CBD5E1',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 3,
  },
  toggleActive: {
    backgroundColor: '#2563EB',
  },
  toggleCircle: {
    height: 20,
    width: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  toggleCircleActive: {
    alignSelf: 'flex-end',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  lastSync: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 10,
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    padding: 15,
    borderRadius: 9,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#94A3B8',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 5,
  },
});

export default DashboardScreen;
