package com.callrecordingapp

import android.app.Activity
import android.content.Intent
import android.net.Uri
import androidx.documentfile.provider.DocumentFile
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap

class FolderPickerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var pickerPromise: Promise? = null
    private val REQUEST_CODE_PICK_FOLDER = 9921

    private val activityEventListener: ActivityEventListener = object : BaseActivityEventListener() {
        override fun onActivityResult(
            activity: Activity,
            requestCode: Int,
            resultCode: Int,
            intent: Intent?
        ) {
            if (requestCode == REQUEST_CODE_PICK_FOLDER) {
                if (pickerPromise != null) {
                    if (resultCode == Activity.RESULT_OK && intent?.data != null) {
                        val treeUri: Uri = intent.data!!

                        val takeFlags: Int = (intent.flags
                                and (Intent.FLAG_GRANT_READ_URI_PERMISSION
                                or Intent.FLAG_GRANT_WRITE_URI_PERMISSION))
                        try {
                            reactApplicationContext.contentResolver.takePersistableUriPermission(
                                treeUri,
                                takeFlags
                            )
                        } catch (e: Exception) {
                            // Permission already granted or non-persistable
                        }

                        val documentFile = DocumentFile.fromTreeUri(reactApplicationContext, treeUri)
                        val folderName = documentFile?.name ?: treeUri.lastPathSegment ?: "Selected Folder"

                        val result: WritableMap = Arguments.createMap()
                        result.putString("uri", treeUri.toString())
                        result.putString("name", folderName)

                        pickerPromise?.resolve(result)
                    } else {
                        pickerPromise?.reject("CANCELLED", "User cancelled folder selection")
                    }
                    pickerPromise = null
                }
            }
        }
    }

    init {
        reactContext.addActivityEventListener(activityEventListener)
    }

    override fun getName(): String = "FolderPicker"

    @ReactMethod
    fun selectFolder(promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            promise.reject("ACTIVITY_NULL", "Activity does not exist")
            return
        }

        pickerPromise = promise
        try {
            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                addFlags(
                    Intent.FLAG_GRANT_READ_URI_PERMISSION or
                            Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
                            Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
                )
            }
            activity.startActivityForResult(intent, REQUEST_CODE_PICK_FOLDER)
        } catch (e: Exception) {
            pickerPromise?.reject("INTENT_ERROR", e.message, e)
            pickerPromise = null
        }
    }

    @ReactMethod
    fun listFolderFiles(folderUriString: String, promise: Promise) {
        try {
            val treeUri = Uri.parse(folderUriString)
            val documentFile = DocumentFile.fromTreeUri(reactApplicationContext, treeUri)

            if (documentFile == null || !documentFile.isDirectory) {
                promise.reject("INVALID_FOLDER", "The provided URI is not a valid directory")
                return
            }

            val filesArray: WritableArray = Arguments.createArray()
            val files = documentFile.listFiles()

            for (file in files) {
                val fileMap: WritableMap = Arguments.createMap()
                fileMap.putString("name", file.name ?: "Unknown")
                fileMap.putString("uri", file.uri.toString())
                fileMap.putDouble("size", file.length().toDouble())
                fileMap.putString("type", file.type ?: if (file.isDirectory) "folder" else "file")
                fileMap.putDouble("lastModified", file.lastModified().toDouble())
                fileMap.putBoolean("isDirectory", file.isDirectory)

                filesArray.pushMap(fileMap)
            }

            promise.resolve(filesArray)
        } catch (e: Exception) {
            promise.reject("LIST_ERROR", e.message, e)
        }
    }
}
