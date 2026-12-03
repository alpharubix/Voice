import { NativeModules } from 'react-native';

const { FolderPicker } = NativeModules;

export interface FileItem {
  name: string;
  uri: string;
  size: number;
  type: string;
  lastModified: number;
  isDirectory: boolean;
}

export interface FolderResult {
  uri: string;
  name: string;
}

export const selectFolder = async (): Promise<FolderResult> => {
  if (!FolderPicker) {
    throw new Error('FolderPicker native module is not available');
  }
  return await FolderPicker.selectFolder();
};

export const listFolderFiles = async (folderUri: string): Promise<FileItem[]> => {
  if (!FolderPicker) {
    throw new Error('FolderPicker native module is not available');
  }
  return await FolderPicker.listFolderFiles(folderUri);
};
