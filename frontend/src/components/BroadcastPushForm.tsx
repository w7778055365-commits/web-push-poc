// 广播推送表单组件
import { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
} from "@mui/material";
import CampaignIcon from "@mui/icons-material/Campaign";

interface BroadcastPushFormProps {
  onSubmit: (data: {
    title: string;
    body: string;
    url: string;
  }) => Promise<void>;
}

const BroadcastPushForm = ({ onSubmit }: BroadcastPushFormProps) => {
  const [title, setTitle] = useState("新的工单待处理");
  const [body, setBody] = useState(
    "系统检测到一条新的服务请求，点击查看详情。"
  );
  const [url, setUrl] = useState("/");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await onSubmit({ title, body, url });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card elevation={3}>
      <CardContent>
        <Typography variant="h5" component="h2" gutterBottom>
          📢 广播推送（向所有订阅者）
        </Typography>

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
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
            startIcon={<CampaignIcon />}
          >
            {loading ? "发送中..." : "发送广播推送"}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};

export default BroadcastPushForm;
