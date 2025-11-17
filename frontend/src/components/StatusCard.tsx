// 状态卡片组件
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Alert,
  Chip,
} from "@mui/material";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import NotificationsOffIcon from "@mui/icons-material/NotificationsOff";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

interface StatusCardProps {
  isSubscribed: boolean;
  identifier: string | null;
  statusMessage: string;
  statusType: "info" | "success" | "warning" | "error";
  onSubscribe: () => void;
  onUnsubscribe: () => void;
  loading: boolean;
}

const StatusCard = ({
  isSubscribed,
  identifier,
  statusMessage,
  statusType,
  onSubscribe,
  onUnsubscribe,
  loading,
}: StatusCardProps) => {
  const handleCopyIdentifier = () => {
    if (identifier) {
      navigator.clipboard.writeText(identifier);
    }
  };

  return (
    <Card elevation={3}>
      <CardContent>
        <Typography variant="h5" component="h2" gutterBottom>
          📊 当前状态
        </Typography>

        <Alert severity={statusType} sx={{ mb: 2 }}>
          {statusMessage}
        </Alert>

        {isSubscribed && identifier && (
          <Box
            sx={{
              bgcolor: "grey.100",
              p: 2,
              borderRadius: 1,
              mb: 2,
            }}
          >
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              浏览器唯一标识（MD5）
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography
                variant="body2"
                component="code"
                sx={{
                  fontFamily: "monospace",
                  bgcolor: "background.paper",
                  p: 1,
                  borderRadius: 0.5,
                  border: "1px dashed",
                  borderColor: "primary.main",
                  color: "primary.main",
                  wordBreak: "break-all",
                  flex: 1,
                }}
              >
                {identifier}
              </Typography>
              <Button
                size="small"
                variant="outlined"
                startIcon={<ContentCopyIcon />}
                onClick={handleCopyIdentifier}
              >
                复制
              </Button>
            </Box>
          </Box>
        )}

        <Box sx={{ display: "flex", gap: 2 }}>
          <Button
            variant="contained"
            color="primary"
            fullWidth
            disabled={isSubscribed || loading}
            onClick={onSubscribe}
            startIcon={<NotificationsActiveIcon />}
          >
            订阅推送通知
          </Button>
          <Button
            variant="contained"
            color="error"
            fullWidth
            disabled={!isSubscribed || loading}
            onClick={onUnsubscribe}
            startIcon={<NotificationsOffIcon />}
          >
            取消订阅
          </Button>
        </Box>

        {isSubscribed && (
          <Box sx={{ mt: 2, textAlign: "center" }}>
            <Chip
              label="已订阅"
              color="success"
              size="small"
              icon={<NotificationsActiveIcon />}
            />
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default StatusCard;
