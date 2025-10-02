import React, { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert, Platform, ScrollView } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { getUserSession } from "../utils/auth";

const BASE = "https://api.projectpal.online/api";

export default function FilesScreen() {
  const [files, setFiles] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getUserSession();
      setSession(s);
      fetchFiles();
    })();
  }, []);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${BASE}/files/list`);
      const data = await res.json().catch(() => null);
      setFiles(data || []);
    } catch (err) {
      Alert.alert("Error", "Could not fetch files");
    } finally {
      setLoading(false);
    }
  };

  const pickAndUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
      if (result.canceled) return;

      const asset = (result.assets && result.assets[0]) || null;
      const normalized = {
        name: asset?.name || result.name || "file",
        size: asset?.size || result.size || 0,
        mimeType: asset?.mimeType || "application/octet-stream",
        uri: asset?.uri || result.uri || null,
        webFile: asset?.file || null,
      };

      await uploadFile(normalized);
    } catch (err) {
      Alert.alert("Pick error", err.message || "Could not pick file");
    }
  };

  const uploadFile = async (sel) => {
    if (!sel) return;
    setUploading(true);
    try {
      const s = await getUserSession();
      const userId = s?.userId || session?.userId || 1;

      const formData = new FormData();
      if (sel.webFile && Platform.OS === "web") {
        formData.append("file", sel.webFile, sel.name);
      } else if (sel.uri && Platform.OS !== "web") {
        formData.append("file", { uri: sel.uri, name: sel.name, type: sel.mimeType });
      }

      formData.append("userId", String(userId));

      const resp = await fetch(`${BASE}/files/upload`, { method: "POST", body: formData });
      if (!resp.ok) {
        Alert.alert("Upload failed", `HTTP ${resp.status}`);
      } else {
        Alert.alert("Uploaded", sel.name);
        await fetchFiles();
      }
    } catch (err) {
      Alert.alert("Upload error", err.message || "Network error");
    } finally {
      setUploading(false);
    }
  };

  const downloadFile = async (filename) => {
    try {
      const url = `${BASE}/files/download/${encodeURIComponent(filename)}`;
      if (Platform.OS === "web") {
        window.open(url, "_blank");
        return;
      }
      const dest = FileSystem.documentDirectory + filename;
      const dl = FileSystem.createDownloadResumable(url, dest);
      const { uri } = await dl.downloadAsync();
      Alert.alert("Downloaded", `Saved to: ${uri}`);
    } catch (err) {
      Alert.alert("Download failed", err.message || "Server error");
    }
  };

  const deleteFile = async (filename) => {
    try {
      const s = await getUserSession();
      const userId = s?.userId || session?.userId || 1;
      const res = await fetch(`${BASE}/files/${encodeURIComponent(filename)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        Alert.alert("Delete failed", `HTTP ${res.status}`);
        return;
      }
      Alert.alert("Deleted");
      fetchFiles();
    } catch (err) {
      Alert.alert("Delete failed", err.message || "Network error");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#2c387e", padding: 20 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Text style={{ fontSize: 26, fontWeight: "bold", color: "white", marginBottom: 16, textAlign: "center" }}>
          My Files
        </Text>

        {/* Upload Button */}
        <TouchableOpacity
          style={{ backgroundColor: "white", padding: 14, borderRadius: 10, marginBottom: 20 }}
          onPress={pickAndUpload}
          disabled={uploading}
        >
          <Text style={{ textAlign: "center", fontWeight: "600", color: "#2c387e" }}>
            {uploading ? "Uploading..." : "Upload File"}
          </Text>
        </TouchableOpacity>

        {/* Files List */}
        <FlatList
          data={files}
          keyExtractor={(item) => `${item.name}`}
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: "white",
                padding: 12,
                borderRadius: 10,
                marginBottom: 12,
              }}
            >
              <Text style={{ fontWeight: "600", color: "#2c387e" }}>{item.name}</Text>
              <Text style={{ fontSize: 12, color: "#555" }}>{item.size || "-"} bytes</Text>
              <View style={{ flexDirection: "row", marginTop: 8 }}>
                <TouchableOpacity
                  onPress={() => downloadFile(item.name)}
                  style={{ marginRight: 16 }}
                >
                  <Text style={{ color: "#2c387e", fontWeight: "600" }}>Download</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteFile(item.name)}>
                  <Text style={{ color: "red", fontWeight: "600" }}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <Text style={{ color: "white", marginTop: 12, textAlign: "center" }}>No files yet.</Text>
          }
        />
      </ScrollView>
    </View>
  );
}
