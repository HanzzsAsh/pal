// app/components/FileList.js
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

export default function FileList({ files, onDownload, onDelete }) {
  return files.map((f, i) => (
    <View key={i} style={{paddingVertical:8,borderBottomWidth:1,borderColor:'#eee'}}>
      <Text>{f.name}</Text>
      <View style={{flexDirection:'row',marginTop:6}}>
        {onDownload && <TouchableOpacity onPress={() => onDownload(f.name)} style={{marginRight:12}}><Text style={{color:'blue'}}>Download</Text></TouchableOpacity>}
        {onDelete && <TouchableOpacity onPress={() => onDelete(f.name)}><Text style={{color:'red'}}>Delete</Text></TouchableOpacity>}
      </View>
    </View>
  ));
}
