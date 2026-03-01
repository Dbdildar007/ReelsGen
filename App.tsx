import React, { useEffect, useState } from "react";
import { View, Text, FlatList, TextInput, ActivityIndicator, TouchableOpacity, StyleSheet, Alert } from "react-native";
import RNFS from "react-native-fs";

const API_BASE = "http://172.20.10.9:8000";

export default function App() {
  const [videos, setVideos] = useState([]);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const [refreshing, setRefreshing] = useState(false);


  const fetchVideos = async () => {
    try {
      const res = await fetch(`${API_BASE}/videos`);
      const data = await res.json();
      if (data.files) {
        setVideos(data.files);
      }
      else {
        Alert.alert("Error", "No files found");
      }
    }
    catch (err) {
      console.error(err);
      Alert.alert("Error", "Failed to fetch videos");
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);


  const onRefresh = async () => {
    setRefreshing(true);
    await fetchVideos();
    setRefreshing(false);
  };


  const handleDownloadChunk = async (filename) => {
    try {
      setLoading(true);
      const fileUrl = `${API_BASE}/chunks/${filename}`;
      const destPath = RNFS.DownloadDirectoryPath + "/" + filename;

      const ret = RNFS.downloadFile({ fromUrl: fileUrl, toFile: destPath });
      const res = await ret.promise;
      setLoading(false);

      if (res.statusCode === 200) {
        Alert.alert("Download complete", `Saved to: ${destPath}`);
      } else {
        Alert.alert("Error", "Download failed with status " + res.statusCode);
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Download failed");
    }
  };

  const handleDownloadYoutube = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video_url: url }),
      });

      const data = await response.json();
      console.log(data, "dddd");

      if (data.status === "success") {
        const fileUrl = `${API_BASE}${data.url}`; // e.g. http://172.20.10.9:8000/chunks/video.mp4
        const destPath = RNFS.DownloadDirectoryPath + "/" + data.filename;

        const ret = RNFS.downloadFile({ fromUrl: fileUrl, toFile: destPath });
        const res = await ret.promise;

        if (res.statusCode === 200) {
          Alert.alert("Download complete", `Saved to: ${destPath}`);
        } else {
          Alert.alert("Error", "Download failed with status " + res.statusCode);
        }
      }

    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Download failed");
    }
    finally {
      setLoading(false);
    }
  };


  return (
    <View style={styles.container}>
      <Text style={styles.title}>Download YouTube Video</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter video URL"
        value={url}
        onChangeText={setUrl}
      />

      <TouchableOpacity style={styles.button} onPress={handleDownloadYoutube} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? "Downloading..." : "Download"}</Text>
      </TouchableOpacity>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007bff" />
          <Text style={styles.loadingText}>Downloading video...</Text>
        </View>
      )}

      <Text style={styles.title}>Available Video Chunks</Text>
      <FlatList
        data={videos}
        keyExtractor={(item) => item}
        numColumns={2}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.filename}>{item}</Text>
            <TouchableOpacity
              style={styles.button}
              onPress={() => handleDownloadChunk(item)}
            >
              <Text style={styles.buttonText}>Download</Text>
            </TouchableOpacity>
          </View>
        )}
        refreshing={refreshing}   // ✅ connect state
        onRefresh={onRefresh}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    marginBottom: 20,
    borderRadius: 5,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
  },
  card: {
    flex: 1,
    backgroundColor: "#fff",
    margin: 8,
    padding: 15,
    borderRadius: 10,
    elevation: 3, // Android shadow
    shadowColor: "#000", // iOS shadow
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    alignItems: "center",
    justifyContent: "center",
  },
  filename: {
    fontSize: 14,
    marginBottom: 10,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#007bff",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 12,
  },
  loadingContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: "#333",
  },
});