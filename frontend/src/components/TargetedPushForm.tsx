// 定向推送表单组件
import { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";

interface TargetedPushFormProps {
  onSubmit: (
    identifier: string,
    data: { title: string; body: string; url: string }
  ) => Promise<void>;
}

const TargetedPushForm = ({ onSubmit }: TargetedPushFormProps) => {
  const [identifier, setIdentifier] = useState("");
  const [title, setTitle] = useState("您有一条专属消息");
  const [body, setBody] = useState("这是一条只发送给您的推送消息。");
  const [url, setUrl] = useState("/");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await onSubmit(identifier, { title, body, url });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card elevation={3}>
      <CardContent>
        <Typography variant="h5" component="h2" gutterBottom>
          🎯 定向推送（向指定浏览器）
        </Typography>

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField
            label="目标浏览器标识（MD5）"
            fullWidth
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="输入32位MD5标识"
            inputProps={{
              pattern: "[a-f0-9]{32}",
            }}
            sx={{ mb: 2 }}
          />

          <TextField
            label="通知标题"
            fullWidth
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            sx={{ mb: 2 }}
          />

          <TextField
            label="通知内容"
            fullWidth
            required
            multiline
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            sx={{ mb: 2 }}
          />

          <TextField
            label="点击后跳转 URL"
            fullWidth
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            sx={{ mb: 2 }}
          />

          <Button
            type="submit"
            variant="contained"
            color="success"
            fullWidth
            disabled={loading}
            startIcon={<SendIcon />}
          >
            {loading ? "发送中..." : "发送定向推送"}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};

export default TargetedPushForm;
