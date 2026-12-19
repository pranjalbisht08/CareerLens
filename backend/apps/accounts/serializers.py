from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()


class RegistrationSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, trim_whitespace=True)
    # The current project uses Django's built-in User model (username max 150).
    email = serializers.EmailField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False, style={"input_type": "password"})

    def validate_full_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Enter your name.")
        return " ".join(value.split())

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

    def validate(self, attrs):
        first_name, _, last_name = attrs["full_name"].partition(" ")
        candidate = User(username=attrs["email"], email=attrs["email"], first_name=first_name, last_name=last_name)
        try:
            validate_password(attrs["password"], user=candidate)
        except ValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)}) from error
        return attrs

    def create(self, validated_data):
        full_name = validated_data.pop("full_name")
        first_name, _, last_name = full_name.partition(" ")
        email = validated_data["email"]
        try:
            with transaction.atomic():
                return User.objects.create_user(
                    username=email,
                    email=email,
                    first_name=first_name,
                    last_name=last_name,
                    password=validated_data["password"],
                )
        except IntegrityError as error:
            # The unique username constraint also closes concurrent duplicate-signup races.
            raise serializers.ValidationError({"email": "An account with this email already exists."}) from error


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    email = serializers.EmailField()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields.pop(self.username_field, None)

    def validate(self, attrs):
        email = attrs.pop("email").strip().lower()
        matches = list(User.objects.filter(email__iexact=email).order_by("pk")[:2])
        user = matches[0] if len(matches) == 1 else None
        # Keep the response generic: don't reveal whether an email is registered.
        attrs[self.username_field] = user.get_username() if user else f"__invalid__{email}"
        return super().validate(attrs)


class ProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "full_name")
        read_only_fields = fields

    def get_full_name(self, user):
        return user.get_full_name()
