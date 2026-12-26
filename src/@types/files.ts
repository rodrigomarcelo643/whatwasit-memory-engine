export interface FsWritable {
  write: (data: Blob | ArrayBuffer | string) => Promise<void>
  close: () => Promise<void>
}

export interface FsReadonlyFileHandle {
  kind: 'file'
  name: string
  getFile: () => Promise<File>
}

export interface FsReadonlyDirHandle {
  kind: 'directory'
  name: string
  values: () => AsyncIterable<FsReadonlyFileHandle | FsReadonlyDirHandle>
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
}

export interface FsFileHandle {
  kind: 'file'
  name: string
  getFile: () => Promise<File>
  createWritable: () => Promise<FsWritable>
}

export interface FsDirHandle {
  kind: 'directory'
  name: string
  values: () => AsyncIterable<FsFileHandle | FsDirHandle>
  getDirectoryHandle: (name: string, opts?: { create?: boolean }) => Promise<FsDirHandle>
  getFileHandle: (name: string, opts?: { create?: boolean }) => Promise<FsFileHandle>
  removeEntry: (name: string) => Promise<void>
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
}

export interface WritableStreamLike {
  write: (data: Blob | string | ArrayBuffer) => Promise<void>
  close: () => Promise<void>
}

export interface FileHandleLike {
  createWritable: () => Promise<WritableStreamLike>
}

export interface DirectoryHandleLike {
  name: string
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<DirectoryHandleLike>
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FileHandleLike>
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
}

export type ShowDirPickerFn = (options?: {
  id?: string
  mode?: 'read' | 'readwrite'
  startIn?: string
}) => Promise<DirectoryHandleLike>

export type OrganizedCategory =
  | 'PDFs & Documents'
  | 'Images & Screenshots'
  | 'Videos & Audio'
  | 'Archives & Installers'
  | 'Other Files'

export type OrganizeMode = 'by-name' | 'by-type' | 'by-date-type'

export interface OrganizerNameRule {
  id: string
  keyword: string
  folderName: string
}

export interface OrganizerPreferences {
  mode: OrganizeMode
  rootFolderName: string
  addDatePrefix: boolean
  groupByFirstLetter: boolean
  nameRules: OrganizerNameRule[]
}

export interface OrganizedFileEntry {
  id: string
  originalName: string
  organizedName: string
  category: OrganizedCategory | string
  monthFolder: string
  dayPrefix: string
  relativePath: string
  fullPath?: string
  sizeBytes: number
  ext: string
  organizedAt: string
  previewUrl?: string
}

export interface ExplorerRoot {
  id: string
  label: string
  path: string
  kind: 'quick' | 'drive' | 'mounted'
}

export interface ExplorerEntry {
  id: string
  name: string
  path: string
  isDirectory: boolean
  sizeBytes: number
  modifiedMs: number
  ext: string
  kind: 'folder' | 'image' | 'document' | 'video' | 'audio' | 'archive' | 'code' | 'other'
}

export interface ExplorerPreview {
  kind: 'image' | 'text' | 'pdf' | 'meta'
  dataUrl?: string
  objectUrl?: string
  text?: string
  truncated?: boolean
}

export interface ExplorerBreadcrumb {
  label: string
  path: string
}
