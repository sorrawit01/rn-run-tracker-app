import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../services/supabase";

//เลือกรูปหรือถ่ายภาพ
const handletakePhoto = async () => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status === "granted") {
    Alert.alert("ขออณุญาตเข้าถึงรูปภาพ");
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.5,
    base64: true,
  });

  // หลังจากถ่ายเรียบร้อยแล้ว เอาไปกับ state ที่เตรียมไว้
  if (!result.canceled) {
    setImage(result.assets[0].uri);
    setSetbase64Image(result.assets[0].base64 || null);
  }
};

export default function Add() {
  const router = useRouter();
  //สร้าง state เพื่อจัดการข้อมูล
  const [location, setLocation] = useState("");
  const [distance, setDistance] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("เช้า");
  const [image, setImage] = useState<string | null>(null);
  const [setbase64Image, setSetbase64Image] = useState<string | null>(null);
  const handleSaveToSupabase = async () => {
    // validate location, distance, image
    if (!location || !distance || !image) {
      Alert.alert("กรุณากรอกข้อมูลให้ครบ");
      return;
    }
    // อัปโหลดรูปไปยัง bucket -> storage -> supabase
    // ตัวแปรเก็บ url ของรูปที่อัปโหลด
    let image_url = null;
    const fileName = "img_" + Date.now() + ".jpg";
    const { error: uploadError } = await supabase.storage
      .from("run_bk")
      .upload(fileName, decode(setbase64Image!), {
        contentType: "image/jpeg",
      });

    if (uploadError) throw uploadError;

    image_url = await supabase.storage.from("run_bk").getPublicUrl(fileName)
      .data.publicUrl;

    const { error: insertError } = await supabase.from("runs").insert({
      location: location,
      distance: distance,
      time_of_day: timeOfDay,
      run_date: new Date().toISOString().split("T")[0],
      image_url: image_url,
    });
    if (insertError) {
      Alert.alert("เกิดข้อผิดพลาดในการบันทึกข้อมูล, กรุณาลองใหม่ ");
      return;
    }

    // บันทึกข้อมูลเรียบร้อยแสดงข้อความแจ้งเตือน และเปิดไปยังหน้า / run
    Alert.alert("บันทึกข้อมูลเรียบร้อย");
    router.back();
    // บันทึกข้อมูลไปยัง Table -> Database -> Supabase
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
        <Text style={styles.titleShow}>สถานที่วิ่ง</Text>
        <TextInput
          placeholder="เช่น สวนลุมพินี"
          style={styles.inputValue}
          value={location}
          onChangeText={setLocation}
        />
        <Text style={styles.titleShow}>ระยะทาง (กิโลเมตร)</Text>
        <TextInput
          placeholder="เช่น 5.5"
          keyboardType="numeric"
          style={styles.inputValue}
          value={distance}
          onChangeText={setDistance}
        />
        <Text style={styles.titleShow}>ช่วงเวลา</Text>
        <View style={{ flexDirection: "row", marginBottom: 10 }}>
          <TouchableOpacity
            onPress={() => setTimeOfDay("เช้า")}
            style={[
              styles.todBtn,
              { backgroundColor: timeOfDay === "เช้า" ? "#1889da" : "#d3d3d3" },
            ]}
          >
            <Text style={{ fontFamily: "Kanit_400Regular", color: "#fff" }}>
              เช้า
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTimeOfDay("เย็น")}
            style={[
              styles.todBtn,
              { backgroundColor: timeOfDay === "เย็น" ? "#1889da" : "#d3d3d3" },
            ]}
          >
            <Text style={{ fontFamily: "Kanit_400Regular", color: "#fff" }}>
              เย็น
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.titleShow}>รูปภาพสถานที่</Text>
        <TouchableOpacity style={styles.takePhotoBtn} onPress={handletakePhoto}>
          {image ? (
            <Image source={{ uri: image }} />
          ) : (
            <View style={{ alignItems: "center" }}>
              <Ionicons name="camera" size={30} color="#d3d3d3" />
              <Text
                style={{ fontFamily: "Kanit_400Regular", color: "#b6b6b6" }}
              >
                กดเพื่อถ่ายภาพ
              </Text>
            </View>
          )}
        </TouchableOpacity>
        {/* ปุ่มบันทึก */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveToSupabase}>
          <Text style={{ fontFamily: "Kanit_700Bold", color: "#fff" }}>
            บันทึกข้อมูล
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  listPadding: {
    padding: 20,
    paddingBottom: 100, // เว้นที่ให้ FAB
  },
  titleShow: {
    fontFamily: "Kanit_700Bold",
    marginBottom: 10,
  },
  inputValue: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    fontFamily: "Kanit_400Regular",
    backgroundColor: "#EFEFEF",
  },
  takePhotoBtn: {
    width: "100%",
    height: 200,
    backgroundColor: "#e9e6e6",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    padding: 15,
    backgroundColor: "#1889da",
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  todBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginRight: 8,
  },
});
